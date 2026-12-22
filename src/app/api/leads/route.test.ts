import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { upsert, findUnique, consumeLeadRateLimit } = vi.hoisted(() => ({
  upsert: vi.fn(),
  findUnique: vi.fn(),
  consumeLeadRateLimit: vi.fn(),
}));

vi.mock("../../../lib/prisma", () => ({
  prisma: {
    lead: { upsert },
    sharedReport: { findUnique },
  },
}));

vi.mock("../../../lib/lead-rate-limit", () => ({ consumeLeadRateLimit }));

import { POST } from "./route";

const shareToken = "7e57d004-2b97-4e7a-9b14-6c8c0b9a2c30";

function makeRequest(body: unknown, headers?: HeadersInit): Request {
  return new Request("https://tokenwise.example/api/leads", {
    method: "POST",
    headers: { "content-type": "application/json", ...Object.fromEntries(new Headers(headers)) },
    body: JSON.stringify(body),
  });
}

async function post(body: unknown, headers?: HeadersInit): Promise<Response> {
  return POST(makeRequest(body, headers));
}

describe("POST /api/leads", () => {
  beforeEach(() => {
    upsert.mockReset();
    findUnique.mockReset();
    consumeLeadRateLimit.mockReset();
    consumeLeadRateLimit.mockResolvedValue(true);
    upsert.mockResolvedValue({ id: "internal-lead-id" });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("creates a lead with normalized email and server-side consent time", async () => {
    const response = await post({
      email: "  Person@Example.COM ",
      name: "  Priya  ",
      consent: true,
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ success: true });
    const args = upsert.mock.calls[0][0];
    expect(args.where).toEqual({ email: "person@example.com" });
    expect(args.create).toMatchObject({
      email: "person@example.com",
      name: "Priya",
      consentedAt: expect.any(Date),
    });
    expect(args.update).toMatchObject({
      consentedAt: expect.any(Date),
      name: "Priya",
    });
    expect(args.select).toEqual({ id: true });
  });

  it("rejects an invalid email", async () => {
    const response = await post({ email: "not-an-email", consent: true });

    expect(response.status).toBe(400);
    expect(upsert).not.toHaveBeenCalled();
  });

  it.each([{ email: "person@example.com" }, { email: "person@example.com", consent: false }])(
    "requires explicit true consent",
    async (body) => {
      const response = await post(body);

      expect(response.status).toBe(400);
      expect(upsert).not.toHaveBeenCalled();
    },
  );

  it("upserts duplicate emails and only updates consent when explicitly submitted", async () => {
    const response = await post({ email: "PERSON@example.com", consent: true });

    expect(response.status).toBe(200);
    expect(upsert).toHaveBeenCalledOnce();
    expect(upsert.mock.calls[0][0].where).toEqual({ email: "person@example.com" });
    expect(upsert.mock.calls[0][0].update.consentedAt).toBeInstanceOf(Date);
  });

  it("supports an omitted optional name", async () => {
    await post({ email: "person@example.com", consent: true });

    expect(upsert.mock.calls[0][0].create).not.toHaveProperty("name");
    expect(upsert.mock.calls[0][0].update).not.toHaveProperty("name");
  });

  it("associates a lead with a valid, unexpired report", async () => {
    findUnique.mockResolvedValue({
      shareToken,
      expiresAt: new Date(Date.now() + 60_000),
      leadId: "private-report-field",
    });

    const response = await post({
      email: "person@example.com",
      consent: true,
      shareToken,
    });

    expect(response.status).toBe(200);
    expect(findUnique).toHaveBeenCalledWith({
      where: { shareToken },
      select: { shareToken: true, expiresAt: true },
    });
    expect(upsert.mock.calls[0][0].create.reports).toEqual({
      connect: { shareToken },
    });
  });

  it.each([
    ["missing report", null],
    ["expired report", { shareToken, expiresAt: new Date(Date.now() - 1) }],
  ])("does not associate a lead with an invalid %s", async (_label, report) => {
    findUnique.mockResolvedValue(report);

    const response = await post({
      email: "person@example.com",
      consent: true,
      shareToken,
    });

    expect(response.status).toBe(200);
    expect(upsert.mock.calls[0][0].create).not.toHaveProperty("reports");
  });

  it("rejects a malformed share token", async () => {
    const response = await post({
      email: "person@example.com",
      consent: true,
      shareToken: "not-a-uuid",
    });

    expect(response.status).toBe(400);
    expect(findUnique).not.toHaveBeenCalled();
    expect(upsert).not.toHaveBeenCalled();
  });

  it("returns 429 when the distributed rate limit is exceeded", async () => {
    consumeLeadRateLimit.mockResolvedValue(false);

    const response = await post(
      { email: "person@example.com", consent: true },
      { "x-forwarded-for": "203.0.113.8" },
    );

    expect(response.status).toBe(429);
    expect(await response.json()).toEqual({
      success: false,
      error: "Too many requests. Please try again later.",
    });
    expect(upsert).not.toHaveBeenCalled();
  });

  it("rejects unexpected request fields", async () => {
    const response = await post({
      email: "person@example.com",
      consent: true,
      leadId: "attempted-private-field",
    });

    expect(response.status).toBe(400);
    expect(upsert).not.toHaveBeenCalled();
  });

  it("returns a generic error when database persistence fails", async () => {
    upsert.mockRejectedValue(new Error("private database details"));

    const response = await post({ email: "person@example.com", consent: true });

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({
      success: false,
      error: "Unable to save your request right now.",
    });
  });

  it("never returns internal identifiers or private lead fields", async () => {
    upsert.mockResolvedValue({
      id: "private-id",
      email: "person@example.com",
      consentedAt: new Date(),
    });

    const response = await post({ email: "person@example.com", consent: true });
    const payload = await response.json();

    expect(payload).toEqual({ success: true });
    expect(JSON.stringify(payload)).not.toContain("private-id");
    expect(JSON.stringify(payload)).not.toContain("person@example.com");
  });
});
