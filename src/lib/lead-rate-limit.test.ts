import { createHmac } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { queryRaw, executeRaw } = vi.hoisted(() => ({
  queryRaw: vi.fn(),
  executeRaw: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("./prisma", () => ({
  prisma: {
    $queryRaw: queryRaw,
    $executeRaw: executeRaw,
  },
}));

import { consumeLeadRateLimit } from "./lead-rate-limit";

const secret = "test-secret-with-more-than-thirty-two-characters";

describe("consumeLeadRateLimit", () => {
  beforeEach(() => {
    vi.stubEnv("LEAD_RATE_LIMIT_HASH_SECRET", secret);
    vi.stubEnv("LEAD_RATE_LIMIT_IP_HEADER", "x-trusted-client-ip");
    queryRaw.mockReset();
    executeRaw.mockReset();
    queryRaw.mockResolvedValue([{ requestCount: 1 }]);
    executeRaw.mockResolvedValue(0);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("uses atomic PostgreSQL buckets and HMACs the configured trusted IP", async () => {
    const rawAddress = "203.0.113.8";
    const headers = new Headers({
      "x-trusted-client-ip": rawAddress,
      "x-forwarded-for": "198.51.100.4",
    });

    await expect(consumeLeadRateLimit(headers)).resolves.toBe(true);

    const queryValues = queryRaw.mock.calls[0].slice(1);
    const expectedHash = createHmac("sha256", secret)
      .update(rawAddress)
      .digest("hex");
    expect(queryValues).toContain(expectedHash);
    expect(queryValues).not.toContain(rawAddress);
    expect(queryValues).not.toContain("198.51.100.4");
    expect(executeRaw).toHaveBeenCalledOnce();
  });

  it("does not trust arbitrary forwarded-for values without a trusted configured header", async () => {
    const headers = new Headers({ "x-forwarded-for": "198.51.100.4" });

    await consumeLeadRateLimit(headers);

    const queryValues = queryRaw.mock.calls[0].slice(1);
    const expectedHash = createHmac("sha256", secret)
      .update("unattributed-client")
      .digest("hex");
    expect(queryValues).toContain(expectedHash);
    expect(queryValues).not.toContain("198.51.100.4");
  });

  it("uses the global bucket for malformed or forwarded address lists", async () => {
    await consumeLeadRateLimit(
      new Headers({ "x-trusted-client-ip": "203.0.113.8, 198.51.100.4" }),
    );

    const queryValues = queryRaw.mock.calls[0].slice(1);
    const expectedHash = createHmac("sha256", secret)
      .update("unattributed-client")
      .digest("hex");
    expect(queryValues).toContain(expectedHash);
    expect(queryValues).not.toContain("203.0.113.8");
  });

  it("rejects requests over the configured request limit", async () => {
    queryRaw.mockResolvedValue([{ requestCount: 11 }]);

    await expect(
      consumeLeadRateLimit(new Headers({ "x-trusted-client-ip": "203.0.113.8" })),
    ).resolves.toBe(false);
  });

  it("fails closed if the HMAC secret is missing or too short", async () => {
    vi.stubEnv("LEAD_RATE_LIMIT_HASH_SECRET", "too-short");

    await expect(consumeLeadRateLimit(new Headers())).rejects.toThrow(
      "Lead rate-limit hashing is not configured.",
    );
    expect(queryRaw).not.toHaveBeenCalled();
  });

  it("uses a separate HMAC bucket for intake requests", async () => {
    const headers = new Headers({
      "x-trusted-client-ip": "203.0.113.8",
    });

    await consumeLeadRateLimit(headers, "intake");

    const queryValues = queryRaw.mock.calls[0].slice(1);
    const expectedHash = createHmac("sha256", secret)
      .update("intake:203.0.113.8")
      .digest("hex");

    expect(queryValues).toContain(expectedHash);
  });

});
