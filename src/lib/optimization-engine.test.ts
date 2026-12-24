import { describe, expect, it } from "vitest";
import {
  calculateBaselineCost,
  optimizePortfolio,
} from "./optimization-engine";
import type { WorkloadPortfolio } from "./workload-types";

describe("Optimization engine", () => {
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
        cachedInputPercentage: 50,
        batchEligiblePercentage: 100,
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

  it("calculates baseline using standard list prices", () => {
    const result = calculateBaselineCost(portfolio);

    expect(result.lines[0].monthlyCost).toBe(7);
    expect(result.lines[1].monthlyCost).toBeCloseTo(0.21);
  });

  it("does not apply caching or batch discounts to baseline", () => {
    const result = calculateBaselineCost(portfolio);

    expect(result.lines[0].monthlyCost).toBe(7);
  });

  it("calculates correct portfolio baseline totals", () => {
    const result = calculateBaselineCost(portfolio);

    expect(result.totalMonthlyCost).toBeCloseTo(7.21);
    expect(result.totalAnnualCost).toBeCloseTo(86.52);
  });

  it("rejects an empty portfolio", () => {
    expect(() =>
      calculateBaselineCost({ workloads: [] }),
    ).toThrow("Portfolio must contain at least one workload.");
  });

  it("retains the original model when no documented alternative exists", () => {
    const result = optimizePortfolio(portfolio);

    expect(result.workloads[0].recommendedModelId).toBe(
      "gpt-6.2-sol",
    );

    expect(result.workloads[1].recommendedModelId).toBe(
      "mistral-small-2603",
    );
  });

  it("applies caching and batch savings without double-counting", () => {
    const result = optimizePortfolio(portfolio);

    expect(result.savings.caching).toBeCloseTo(0.95);
    expect(result.savings.batch).toBeCloseTo(3.025);
    expect(result.savings.modelDowngrade).toBe(0);
    expect(result.savings.committedCapacity).toBe(0);

    expect(result.workloads[0].optimizedMonthlyCost).toBeCloseTo(
      3.025,
    );

    expect(result.savings.total).toBeCloseTo(
      result.monthlySavings,
    );
  });

  it("selects a cheaper documented model for coding workloads", () => {
    const codingPortfolio: WorkloadPortfolio = {
      workloads: [
        {
          id: "coding",
          name: "Code Generation",
          modelId: "gpt-6.2-sol",
          taskCategory: "code_generation",
          qualityRequirement: "good_enough",
          complexity: "medium",
          monthlyRequests: 1000,
          averageInputTokens: 1000,
          averageOutputTokens: 500,
          cachedInputPercentage: 0,
          batchEligiblePercentage: 0,
        },
      ],
    };

    const result = optimizePortfolio(codingPortfolio);

    expect(result.workloads[0].recommendedModelId).toBe(
      "mistral-small-2603",
    );

    expect(result.savings.modelDowngrade).toBeCloseTo(6.55);
    expect(result.optimizedMonthlyCost).toBeCloseTo(0.45);
  });

  it("retains the original model for frontier workloads", () => {
    const result = optimizePortfolio({
      workloads: [
        {
          ...portfolio.workloads[0],
          taskCategory: "code_generation",
          qualityRequirement: "frontier",
        },
      ],
    });

    expect(result.workloads[0].recommendedModelId).toBe("gpt-6.2-sol");
    expect(result.savings.modelDowngrade).toBe(0);
    expect(result.workloads[0].reasoning).toContain(
      "frontier requirement prevented automatic model substitution",
    );
    expect(result.workloads[0].reasoning).not.toContain(
      "No verified quality benchmarks are available",
    );
  });

  it.each(["good_enough", "cheapest_that_works"] as const)(
    "selects the lowest-cost documented model for %s without asserting quality equivalence",
    (qualityRequirement) => {
      const result = optimizePortfolio({
        workloads: [
          {
            ...portfolio.workloads[0],
            taskCategory: "code_generation",
            qualityRequirement,
          },
        ],
      });

      expect(result.workloads[0].recommendedModelId).toBe("mistral-small-2603");
      expect(result.savings.modelDowngrade).toBeCloseTo(6.55);
      expect(result.workloads[0].reasoning).toContain(
        "no quality equivalence is asserted",
      );
      expect(result.workloads[0].reasoning).toContain(
        "No verified quality benchmarks are available to distinguish good_enough from cheapest_that_works",
      );
    },
  );

  it.each(["good_enough", "cheapest_that_works"] as const)(
    "retains the original model for unsupported task evidence with %s",
    (qualityRequirement) => {
      const result = optimizePortfolio({
        workloads: [
          {
            ...portfolio.workloads[0],
            taskCategory: "rag_qa",
            qualityRequirement,
          },
        ],
      });

      expect(result.workloads[0].recommendedModelId).toBe("gpt-6.2-sol");
      expect(result.savings.modelDowngrade).toBe(0);
      expect(result.workloads[0].reasoning).toContain(
        "no cheaper alternative with documented task support was established",
      );
    },
  );

  it.each(["good_enough", "cheapest_that_works"] as const)(
    "retains the original model when no cheaper eligible alternative exists for %s",
    (qualityRequirement) => {
      const result = optimizePortfolio({
        workloads: [
          {
            ...portfolio.workloads[1],
            taskCategory: "code_generation",
            qualityRequirement,
          },
        ],
      });

      expect(result.workloads[0].recommendedModelId).toBe("mistral-small-2603");
      expect(result.savings.modelDowngrade).toBe(0);
      expect(result.workloads[0].reasoning).toContain(
        "no cheaper alternative with documented task support was established",
      );
    },
  );

  it("does not apply commitment discounts by default", () => {
    const result = optimizePortfolio(portfolio);

    expect(result.savings.committedCapacity).toBe(0);
  });

  it("applies commitment discounts only when explicitly requested", () => {
    const result = optimizePortfolio(portfolio, {
      includeCommittedCapacityScenario: true,
      commitmentDiscountRate: 0.20,
    });

    expect(result.savings.committedCapacity).toBeCloseTo(0.647);
    expect(result.savings.total).toBeCloseTo(
      result.monthlySavings,
    );
  });

  it("applies exactly a 20% commitment discount to a single workload", () => {
    const singleWorkload: WorkloadPortfolio = {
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
          cachedInputPercentage: 0,
          batchEligiblePercentage: 0,
        },
      ],
    };

    const result = optimizePortfolio(singleWorkload, {
      includeCommittedCapacityScenario: true,
      commitmentDiscountRate: 0.2,
    });

    expect(result.baselineMonthlyCost).toBeCloseTo(7);
    expect(result.optimizedMonthlyCost).toBeCloseTo(5.6);
    expect(result.savings.committedCapacity).toBeCloseTo(1.4);
    expect(result.monthlySavings).toBeCloseTo(1.4);
    expect(result.savings.total).toBeCloseTo(1.4);
  });

  it("preserves the full cost when commitment is disabled for a single workload", () => {
    const singleWorkload: WorkloadPortfolio = {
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
          cachedInputPercentage: 0,
          batchEligiblePercentage: 0,
        },
      ],
    };

    const result = optimizePortfolio(singleWorkload);

    expect(result.baselineMonthlyCost).toBeCloseTo(7);
    expect(result.optimizedMonthlyCost).toBeCloseTo(7);
    expect(result.savings.committedCapacity).toBe(0);
    expect(result.monthlySavings).toBe(0);
  });


  it("rejects an invalid commitment discount rate", () => {
    expect(() =>
      optimizePortfolio(portfolio, {
        includeCommittedCapacityScenario: true,
        commitmentDiscountRate: 1.5,
      }),
    ).toThrow("Commitment discount rate must be between 0 and 1.");
  });

  it("returns at most three alternative models for each workload", () => {
    const result = optimizePortfolio({
      workloads: [
        {
          ...portfolio.workloads[0],
          taskCategory: "code_generation",
          cachedInputPercentage: 0,
          batchEligiblePercentage: 0,
        },
      ],
    });

    expect(result.workloads[0].alternatives.length).toBeLessThanOrEqual(3);
  });

  it("excludes the current model from alternative recommendations", () => {
    const result = optimizePortfolio({
      workloads: [
        {
          ...portfolio.workloads[0],
          taskCategory: "code_generation",
          cachedInputPercentage: 0,
          batchEligiblePercentage: 0,
        },
      ],
    });

    expect(
      result.workloads[0].alternatives.every(
        (alternative) => alternative.modelId !== "gpt-6.2-sol",
      ),
    ).toBe(true);
  });

  it("ranks alternatives by ascending standard monthly cost", () => {
    const result = optimizePortfolio({
      workloads: [
        {
          ...portfolio.workloads[0],
          taskCategory: "code_generation",
          cachedInputPercentage: 0,
          batchEligiblePercentage: 0,
        },
      ],
    });

    const costs = result.workloads[0].alternatives.map(
      (alternative) => alternative.monthlyCost,
    );

    expect(costs).toEqual([...costs].sort((first, second) => first - second));
  });

  it("returns no alternatives when current model task support is undocumented", () => {
    const result = optimizePortfolio({
      workloads: [
        {
          ...portfolio.workloads[0],
          taskCategory: "rag_qa",
          cachedInputPercentage: 0,
          batchEligiblePercentage: 0,
        },
      ],
    });

    expect(result.workloads[0].alternatives).toEqual([]);
  });

});
