import { describe, it, expect } from "vitest";
import { calculatePortfolioCost } from "./portfolio-costing";
import type { WorkloadPortfolio } from "./workload-types";

const portfolio: WorkloadPortfolio = {
  workloads: [
    {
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
    },
    {
      id: "summaries",
      name: "Document Summaries",
      modelId: "mistral-small-2603",
      taskCategory: "summarisation",
      qualityRequirement: "good_enough",
      complexity: "low",
      monthlyRequests: 100,
      averageInputTokens: 10000,
      averageOutputTokens: 1000,
      cachedInputPercentage: 0,
      batchEligiblePercentage: 0,
    },
  ],
};

describe("calculatePortfolioCost", () => {
  it("calculates monthly token usage and cost for each workload", () => {
    const result = calculatePortfolioCost(portfolio);

    expect(result.lines).toHaveLength(2);

    expect(result.lines[0]).toMatchObject({
      workloadId: "support",
      monthlyInputTokens: 1_000_000,
      monthlyCachedInputTokens: 200_000,
      monthlyOutputTokens: 500_000,
      monthlyCost: 6.62,
      annualCost: 79.44,
    });

    expect(result.lines[1]).toMatchObject({
      workloadId: "summaries",
      monthlyInputTokens: 1_000_000,
      monthlyCachedInputTokens: 0,
      monthlyOutputTokens: 100_000,
      monthlyCost: 0.21,
      annualCost: 2.52,
    });
  });

  it("calculates aggregate monthly and annual portfolio costs", () => {
    const result = calculatePortfolioCost(portfolio);

    expect(result.totalMonthlyCost).toBeCloseTo(6.83);
    expect(result.totalAnnualCost).toBeCloseTo(81.96);
  });

  it("returns zero cost for a workload with zero requests", () => {
    const zeroPortfolio: WorkloadPortfolio = {
      workloads: [
        {
          ...portfolio.workloads[0],
          monthlyRequests: 0,
        },
      ],
    };

    const result = calculatePortfolioCost(zeroPortfolio);

    expect(result.totalMonthlyCost).toBe(0);
    expect(result.totalAnnualCost).toBe(0);
  });

  it("rejects cached tokens when the model has no cached-input pricing", () => {
    const invalidPortfolio: WorkloadPortfolio = {
      workloads: [
        {
          ...portfolio.workloads[1],
          cachedInputPercentage: 50,
        },
      ],
    };

    expect(() => calculatePortfolioCost(invalidPortfolio)).toThrow(
      "Cached input tokens require a cached input price.",
    );
  });

  it("rejects token usage exceeding the safe integer range", () => {
    const invalidPortfolio: WorkloadPortfolio = {
      workloads: [
        {
          ...portfolio.workloads[0],
          monthlyRequests: Number.MAX_SAFE_INTEGER,
          averageInputTokens: 2,
        },
      ],
    };

    expect(() => calculatePortfolioCost(invalidPortfolio)).toThrow(
      'Monthly input tokens for "Customer Support" exceeds the safe integer range.',
    );
  });

  it("rejects an empty portfolio", () => {
    expect(() =>
      calculatePortfolioCost({ workloads: [] }),
    ).toThrow("Portfolio must contain at least one workload.");
  });

  it("uses standard pricing when 0% of requests are batch eligible", () => {
    const result = calculatePortfolioCost({
      workloads: [
        { ...portfolio.workloads[0], batchEligiblePercentage: 0 },
      ],
    });

    expect(result.lines[0].monthlyCost).toBeCloseTo(6.62);
  });

  it("uses batch pricing when 100% of requests are batch eligible", () => {
    const result = calculatePortfolioCost({
      workloads: [
        { ...portfolio.workloads[0], batchEligiblePercentage: 100 },
      ],
    });

    expect(result.lines[0].monthlyCost).toBeCloseTo(3.31);
  });

  it("blends standard and batch pricing for partially eligible workloads", () => {
    const result = calculatePortfolioCost({
      workloads: [
        { ...portfolio.workloads[0], batchEligiblePercentage: 50 },
      ],
    });

    expect(result.lines[0].monthlyCost).toBeCloseTo(4.965);
  });

  it("rejects batch processing when the selected model has no batch pricing", () => {
    const invalidPortfolio: WorkloadPortfolio = {
      workloads: [
        {
          ...portfolio.workloads[1],
          batchEligiblePercentage: 50,
        },
      ],
    };

    expect(() => calculatePortfolioCost(invalidPortfolio)).toThrow(
      'Model "Mistral Small 4" does not support batch pricing.',
    );
  });
});
