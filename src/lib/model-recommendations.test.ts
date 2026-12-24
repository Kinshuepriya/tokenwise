
import { describe, expect, it } from "vitest";
import { pricingCatalog } from "./pricing-catalog";
import { recommendModels } from "./model-recommendations";
import { capabilityRegistry } from "./model-capabilities";
import type { CatalogWorkload } from "./catalog-costing";

describe("Model recommendations", () => {
  const workload: CatalogWorkload = {
    modelId: "gpt-6.2-sol",
    monthlyInputTokens: 1_000_000,
    monthlyOutputTokens: 1_000_000,
  };

  const codingOptions = { taskCategory: "code_generation" as const };

  it("ranks documented coding models by monthly cost", () => {
    const recommendations = recommendModels(workload, codingOptions);
    const costs = recommendations.map((item) => item.monthlyCost);

    expect(costs).toEqual([...costs].sort((a, b) => a - b));
    expect(recommendations[0]?.modelId).toBe("mistral-small-2603");
  });

  it("includes the current model and marks it as current", () => {
    const recommendations = recommendModels(workload, codingOptions);
    const current = recommendations.filter((item) => item.isCurrentModel);

    expect(current).toHaveLength(1);
    expect(current[0]).toMatchObject({
      modelId: "gpt-6.2-sol",
      modelName: "GPT-6.2 Sol",
      provider: "OpenAI",
      isCurrentModel: true,
    });
  });

  it("calculates monthly savings against the current model", () => {
    const recommendation = recommendModels(workload, codingOptions).find(
      (item) => item.modelId === "mistral-small-2603"
    );

    expect(recommendation).toMatchObject({
      monthlyCost: 0.75,
      monthlySavings: 11.25,
      savingsPercentage: 93.75,
    });
  });

  it("includes documented capability evidence and source metadata", () => {
    const recommendation = recommendModels(workload, codingOptions).find(
      (item) => item.modelId === "mistral-small-2603"
    );

    expect(recommendation?.evidenceSummary).toBeTruthy();
    expect(recommendation?.sourceUrl).toContain("https://");
    expect(recommendation?.verifiedAt).toBeTruthy();
  });

  it("excludes models without cached pricing", () => {
    const model = pricingCatalog.find(
      (item) => item.id === "claude-sonnet-5-6"
    );
    expect(model).toBeDefined();
    if (!model) return;

    const original = model.cachedInputPrice;
    model.cachedInputPrice = undefined;

    try {
      const recommendations = recommendModels(
        { ...workload, monthlyCachedInputTokens: 100_000 },
        codingOptions
      );

      expect(recommendations.map((item) => item.modelId)).not.toContain(
        model.id
      );
    } finally {
      model.cachedInputPrice = original;
    }
  });

  it("excludes models without required batch pricing", () => {
    const recommendations = recommendModels(workload, {
      ...codingOptions,
      batchEligiblePercentage: 50,
    });

    expect(recommendations.map((item) => item.modelId)).toEqual([
      "gpt-6.2-sol",
      "claude-sonnet-5-6",
    ]);
  });

  it("preserves catalogue order for equal-cost models", () => {
    const recommendations = recommendModels(
      { ...workload, monthlyInputTokens: 0, monthlyOutputTokens: 0 },
      codingOptions
    );

    expect(recommendations.map((item) => item.modelId)).toEqual(
      capabilityRegistry
        .map((profile) => profile.modelId)
        .filter((modelId) => pricingCatalog.some((model) => model.id === modelId))
    );
  });

  it("returns finite values and zero savings for a zero-token workload", () => {
    const recommendations = recommendModels(
      { ...workload, monthlyInputTokens: 0, monthlyOutputTokens: 0 },
      codingOptions
    );

    expect(recommendations.length).toBeGreaterThan(0);

    for (const item of recommendations) {
      expect(Number.isFinite(item.monthlyCost)).toBe(true);
      expect(Number.isFinite(item.monthlySavings)).toBe(true);
      expect(item.savingsPercentage).toBe(0);
    }
  });

  it("applies the monthly budget", () => {
    const recommendations = recommendModels(workload, {
      ...codingOptions,
      maxMonthlyCost: 1,
    });

    expect(
      recommendations.every((item) => item.monthlyCost <= 1)
    ).toBe(true);
  });

  it("rejects unsupported task categories for the current model", () => {
    expect(() =>
      recommendModels(workload, { taskCategory: "classification_extraction" })
    ).toThrow("no documented support");
  });

  it("throws for an unknown current model ID", () => {
    expect(() =>
      recommendModels(
        { ...workload, modelId: "unknown-model" },
        codingOptions
      )
    ).toThrow("Unknown model ID: unknown-model");
  });

  it("rejects invalid token counts", () => {
    expect(() =>
      recommendModels(
        { ...workload, monthlyInputTokens: -1 },
        codingOptions
      )
    ).toThrow("Token counts must be non-negative safe integers.");

    expect(() =>
      recommendModels(
        { ...workload, monthlyOutputTokens: 1.5 },
        codingOptions
      )
    ).toThrow("Token counts must be non-negative safe integers.");
  });

  it("rejects invalid batch percentages", () => {
    expect(() =>
      recommendModels(workload, {
        ...codingOptions,
        batchEligiblePercentage: 101,
      })
    ).toThrow("Batch-eligible percentage must be between 0 and 100.");
  });

  it("rejects negative monthly budgets", () => {
    expect(() =>
      recommendModels(workload, {
        ...codingOptions,
        maxMonthlyCost: -1,
      })
    ).toThrow("Maximum monthly cost must be non-negative.");
  });
});
