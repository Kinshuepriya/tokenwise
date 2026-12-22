import { beforeEach, describe, expect, it, vi } from "vitest";

const { findUnique } = vi.hoisted(() => ({
  findUnique: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("./prisma", () => ({
  prisma: {
    sharedReport: {
      findUnique,
    },
  },
}));

import { getPublicSharedReport } from "./shared-reports";

const shareToken = "7e57d004-2b97-4e7a-9b14-6c8c0b9a2c30";
const result = {
  baselineMonthlyCost: 10,
  optimizedMonthlyCost: 5,
  monthlySavings: 5,
  annualSavings: 60,
  savingsPercentage: 50,
  savings: {
    modelDowngrade: 3,
    caching: 1,
    batch: 1,
    committedCapacity: 0,
    total: 5,
  },
  workloads: [
    {
      workloadName: "Support",
      originalModelName: "GPT-6.2 Sol",
      recommendedModelName: "Mistral Small 4",
      baselineMonthlyCost: 10,
      optimizedMonthlyCost: 5,
      monthlySavings: 5,
      savingsPercentage: 50,
      reasoning: "Documented support and compatible pricing.",
      workloadId: "private-workload-id",
      modelId: "private-model-id",
    },
  ],
};

describe("getPublicSharedReport", () => {
  beforeEach(() => {
    findUnique.mockReset();
  });

  it("loads an unexpired report and exposes only display fields", async () => {
    findUnique.mockResolvedValue({
      reportData: {
        version: 1,
        inputs: { private: "input data" },
        result,
      },
      expiresAt: new Date(Date.now() + 60_000),
    });

    const report = await getPublicSharedReport(shareToken);

    expect(report).toEqual({
      ...result,
      workloads: [
        {
          workloadName: "Support",
          originalModelName: "GPT-6.2 Sol",
          recommendedModelName: "Mistral Small 4",
          baselineMonthlyCost: 10,
          optimizedMonthlyCost: 5,
          monthlySavings: 5,
          savingsPercentage: 50,
          reasoning: "Documented support and compatible pricing.",
        },
      ],
    });
    expect(findUnique).toHaveBeenCalledWith({
      where: { shareToken },
      select: { reportData: true, expiresAt: true },
    });
  });

  it("rejects malformed tokens before querying", async () => {
    await expect(getPublicSharedReport("not-a-token")).resolves.toBeNull();
    expect(findUnique).not.toHaveBeenCalled();
  });

  it("returns null when the report does not exist", async () => {
    findUnique.mockResolvedValue(null);

    await expect(getPublicSharedReport(shareToken)).resolves.toBeNull();
  });

  it("returns null when the stored expiry has passed", async () => {
    findUnique.mockResolvedValue({
      reportData: { version: 1, result },
      expiresAt: new Date(Date.now() - 1),
    });

    await expect(getPublicSharedReport(shareToken)).resolves.toBeNull();
  });

  it("propagates database failures for the API layer to handle generically", async () => {
    findUnique.mockRejectedValue(new Error("private database details"));

    await expect(getPublicSharedReport(shareToken)).rejects.toThrow(
      "private database details",
    );
  });
});
