import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { getPublicSharedReport } = vi.hoisted(() => ({
  getPublicSharedReport: vi.fn(),
}));

vi.mock("../../../../lib/shared-reports", () => ({
  getPublicSharedReport,
}));

import { GET } from "./route";

const shareToken = "7e57d004-2b97-4e7a-9b14-6c8c0b9a2c30";
const publicResult = {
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
    },
  ],
};

function context(token: string): Parameters<typeof GET>[1] {
  return { params: Promise.resolve({ shareToken: token }) };
}

async function getResponse(token = shareToken): Promise<Response> {
  return GET(new Request(`https://tokenwise.example/api/reports/${token}`), context(token));
}

describe("GET /api/reports/[shareToken]", () => {
  beforeEach(() => {
    getPublicSharedReport.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns the display report without private fields", async () => {
    getPublicSharedReport.mockResolvedValue(publicResult);

    const response = await getResponse();
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload).toEqual({
      success: true,
      report: {
        baselineMonthlyCost: 10,
        optimizedMonthlyCost: 5,
        monthlySavings: 5,
        annualSavings: 60,
        savingsPercentage: 50,
        savings: publicResult.savings,
        workloads: publicResult.workloads,
      },
    });
    expect(getPublicSharedReport).toHaveBeenCalledWith(shareToken);
  });

  it("returns not found for malformed share-token input", async () => {
    getPublicSharedReport.mockResolvedValue(null);
    const response = await getResponse("not-a-token");

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({
      success: false,
      error: "Report not found or expired.",
    });
    expect(getPublicSharedReport).toHaveBeenCalledWith("not-a-token");
  });

  it("returns the same not-found response for nonexistent reports", async () => {
    getPublicSharedReport.mockResolvedValue(null);

    const response = await getResponse();

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({
      success: false,
      error: "Report not found or expired.",
    });
  });

  it("returns the same not-found response for expired reports", async () => {
    getPublicSharedReport.mockResolvedValue(null);

    const response = await getResponse();

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({
      success: false,
      error: "Report not found or expired.",
    });
  });

  it("returns a generic server error when the database query fails", async () => {
    getPublicSharedReport.mockRejectedValue(new Error("private database details"));

    const response = await getResponse();

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({
      success: false,
      error: "Unable to load report right now.",
    });
  });
});
