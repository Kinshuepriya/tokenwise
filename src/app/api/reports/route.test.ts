import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { createReport, optimize } = vi.hoisted(() => ({
  createReport: vi.fn(),
  optimize: vi.fn(),
}));

vi.mock("../../../lib/prisma", () => ({
  prisma: {
    sharedReport: {
      create: createReport,
    },
  },
}));

vi.mock("../../../lib/optimization-engine", () => ({
  optimizePortfolio: optimize,
}));

import { POST } from "./route";

const workload = {
  id: "support",
  name: "Customer Support",
  modelId: "gpt-6.2-sol",
  taskCategory: "classification_extraction",
  qualityRequirement: "good_enough",
  complexity: "medium",
  monthlyRequests: 1000,
  averageInputTokens: 1000,
  averageOutputTokens: 500,
  cachedInputPercentage: 20,
  batchEligiblePercentage: 0,
};

const optimizationResult = {
  baselineMonthlyCost: 10,
  baselineAnnualCost: 120,
  optimizedMonthlyCost: 5,
  optimizedAnnualCost: 60,
  monthlySavings: 5,
  annualSavings: 60,
  savingsPercentage: 50,
  savings: {
    modelDowngrade: 5,
    caching: 0,
    batch: 0,
    committedCapacity: 0,
    total: 5,
  },
  workloads: [],
};

function makeRequest(body: unknown): Request {
  return new Request("https://tokenwise.example/api/reports", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

async function responseBody(
  response: Response,
): Promise<Record<string, unknown>> {
  return response.json() as Promise<Record<string, unknown>>;
}

describe("POST /api/reports", () => {
  beforeEach(() => {
    vi.stubEnv("APP_URL", "https://tokenwise.example");
    createReport.mockReset();
    optimize.mockReset();
    optimize.mockReturnValue(optimizationResult);
    createReport.mockImplementation(async ({ data }) => ({
      shareToken: data.shareToken ?? "7e57d004-2b97-4e7a-9b14-6c8c0b9a2c30",
      expiresAt: data.expiresAt,
    }));
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("rejects malformed JSON", async () => {
    const request = new Request("https://tokenwise.example/api/reports", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{invalid",
    });

    const response = await POST(request);
    expect(response.status).toBe(400);
    expect(await responseBody(response)).toEqual({
      success: false,
      error: "Malformed JSON request body.",
    });
    expect(optimize).not.toHaveBeenCalled();
    expect(createReport).not.toHaveBeenCalled();
  });

  it.each([
    { workloads: [] },
    {
      workloads: Array.from({ length: 21 }, (_, index) => ({
        ...workload,
        id: `w-${index}`,
      })),
    },
    { workloads: [{ ...workload, modelId: "unknown-model" }] },
    { workloads: [{ ...workload, taskCategory: "unknown" }] },
    { workloads: [{ ...workload, complexity: "unknown" }] },
    {
      workloads: [
        { ...workload, monthlyRequests: Number.MAX_SAFE_INTEGER + 1 },
      ],
    },
    { workloads: [{ ...workload, averageInputTokens: -1 }] },
    { workloads: [{ ...workload, cachedInputPercentage: 100.1 }] },
    { workloads: [workload], includeCommittedCapacityScenario: "true" },
    { workloads: [workload], clientResult: optimizationResult },
  ])("rejects invalid report input %#", async (body) => {
    const response = await POST(makeRequest(body));
    expect(response.status).toBe(400);
    expect(await responseBody(response)).toEqual({
      success: false,
      error: "Invalid report request.",
    });
    expect(optimize).not.toHaveBeenCalled();
    expect(createReport).not.toHaveBeenCalled();
  });

  it("uses APP_URL as the canonical origin despite a manipulated request host", async () => {
    const before = Date.now();
    const request = new Request("https://attacker.example/api/reports", {
      method: "POST",
      headers: { "content-type": "application/json", host: "attacker.example" },
      body: JSON.stringify({
        workloads: [workload],
        includeCommittedCapacityScenario: true,
      }),
    });
    const response = await POST(request);

    expect(response.status).toBe(201);
    const payload = await responseBody(response);
    expect(payload).toMatchObject({
      success: true,
      shareToken: "7e57d004-2b97-4e7a-9b14-6c8c0b9a2c30",
      shareUrl:
        "https://tokenwise.example/report/7e57d004-2b97-4e7a-9b14-6c8c0b9a2c30",
    });
    const expiry = new Date(payload.expiresAt as string).getTime();
    expect(expiry).toBeGreaterThanOrEqual(before + 30 * 24 * 60 * 60 * 1000);
    expect(expiry).toBeLessThanOrEqual(Date.now() + 30 * 24 * 60 * 60 * 1000);
    expect(optimize).toHaveBeenCalledWith(
      { workloads: [workload] },
      { includeCommittedCapacityScenario: true },
    );
    expect(createReport).toHaveBeenCalledOnce();
    const createArgs = createReport.mock.calls[0][0];
    expect(createArgs.data).toMatchObject({
      reportData: {
        version: 1,
        inputs: {
          workloads: [workload],
          options: { includeCommittedCapacityScenario: true },
        },
        result: optimizationResult,
      },
    });
    expect(createArgs.data.shareToken).toBeUndefined();
    expect(createArgs.data).not.toHaveProperty("lead");
    expect(createArgs.data).not.toHaveProperty("leadId");
  });

  it.each([undefined, "not-a-url", "ftp://tokenwise.example"])(
    "rejects missing or invalid APP_URL (%s) before persistence",
    async (appUrl) => {
      if (appUrl === undefined) {
        vi.stubEnv("APP_URL", undefined);
      } else {
        vi.stubEnv("APP_URL", appUrl);
      }

      const response = await POST(makeRequest({ workloads: [workload] }));

      expect(response.status).toBe(500);
      expect(await responseBody(response)).toEqual({
        success: false,
        error: "Unable to create report right now.",
      });
      expect(createReport).not.toHaveBeenCalled();
    },
  );

  it("returns a generic error when report persistence fails", async () => {
    createReport.mockRejectedValueOnce(
      new Error("database password must not be exposed"),
    );

    const response = await POST(makeRequest({ workloads: [workload] }));
    expect(response.status).toBe(500);
    expect(await responseBody(response)).toEqual({
      success: false,
      error: "Unable to create report right now.",
    });
  });
});