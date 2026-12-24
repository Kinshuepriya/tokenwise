import { beforeEach, describe, expect, it, vi } from "vitest";

const { queryRaw } = vi.hoisted(() => ({
  queryRaw: vi.fn(),
}));

vi.mock("server-only", () => ({}));

vi.mock("./prisma", () => ({
  prisma: {
    $queryRaw: queryRaw,
  },
}));

import { reserveIntakeBudget } from "./intake-daily-budget";

describe("reserveIntakeBudget", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns true when the daily reservation succeeds", async () => {
    queryRaw.mockResolvedValue([{ dayKey: "2026-12-23" }]);

    await expect(reserveIntakeBudget()).resolves.toBe(true);
    expect(queryRaw).toHaveBeenCalledTimes(1);
  });

  it("returns false when the daily budget is exhausted", async () => {
    queryRaw.mockResolvedValue([]);

    await expect(reserveIntakeBudget()).resolves.toBe(false);
    expect(queryRaw).toHaveBeenCalledTimes(1);
  });

  it("uses an atomic upsert with a daily budget condition", async () => {
    queryRaw.mockResolvedValue([{ dayKey: "2026-12-23" }]);

    await reserveIntakeBudget();

    const [sql, ...values] = queryRaw.mock.calls[0];
    const statement = Array.from(sql).join("?");

    expect(statement).toContain("ON CONFLICT");
    expect(statement).toContain("WHERE");
    expect(statement).toContain("RETURNING");
    expect(statement).toContain("CURRENT_TIMESTAMP AT TIME ZONE 'UTC'");
    expect(values).toContain(BigInt(5_000));
    expect(values).toContain(BigInt(5_000_000));
  });

  it("propagates database errors", async () => {
    queryRaw.mockRejectedValue(new Error("Database unavailable"));

    await expect(reserveIntakeBudget()).rejects.toThrow(
      "Database unavailable",
    );
  });
});
