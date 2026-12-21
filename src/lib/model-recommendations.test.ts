import { describe, expect, it } from "vitest";
import { pricingCatalog } from "./pricing-catalog";
import { recommendModels } from "./model-recommendations";
import type { CatalogWorkload } from "./catalog-costing";

describe("Model recommendations", () => {
  const workload: CatalogWorkload = {
    modelId: "gpt-6.2-sol",
    monthlyInputTokens: 1_000_000,
    monthlyOutputTokens: 1_000_000,
  };

  it("ranks models by monthly cost in ascending order", () => {
    const recommendations = recommendModels(workload);
    const costs = recommendations.map((recommendation) => recommendation.monthlyCost);

    expect(costs).toEqual([...costs].sort((left, right) => left - right));
    expect(recommendations[0]?.modelId).toBe("mistral-small-4");
  });

  it("includes the current model and marks it as current", () => {
    const recommendations = recommendModels(workload);
    const currentRecommendations = recommendations.filter(
      (recommendation) => recommendation.isCurrentModel
    );

    expect(currentRecommendations).toHaveLength(1);
    expect(currentRecommendations[0]).toMatchObject({
      modelId: workload.modelId,
      modelName: "GPT-6.2 Sol",
      provider: "OpenAI",
      isCurrentModel: true,
    });
  });

  it("calculates monthly savings and savings percentage against the current model", () => {
    const recommendation = recommendModels(workload).find(
      (candidate) => candidate.modelId === "mistral-small-4"
    );

    expect(recommendation).toMatchObject({
      monthlyCost: 0.75,
      monthlySavings: 11.25,
      savingsPercentage: 93.75,
    });
  });

  it("excludes models without cached pricing when cached tokens are used", () => {
    const model = pricingCatalog.find((candidate) => candidate.id === "claude-sonnet-5-5");
    expect(model).toBeDefined();
    if (!model) return;

    const originalCachedInputPrice = model.cachedInputPrice;
    model.cachedInputPrice = undefined;

    try {
      const recommendations = recommendModels({
        ...workload,
        monthlyCachedInputTokens: 100_000,
      });

      expect(recommendations.map((recommendation) => recommendation.modelId)).not.toContain(
        model.id
      );
    } finally {
      model.cachedInputPrice = originalCachedInputPrice;
    }
  });

  it("preserves catalogue order for equal-cost models", () => {
    const recommendations = recommendModels({
      ...workload,
      monthlyInputTokens: 0,
      monthlyOutputTokens: 0,
    });
    const recommendationIds = recommendations.map(
      (recommendation) => recommendation.modelId
    );

    expect(recommendationIds).toEqual(pricingCatalog.map((model) => model.id));
  });

  it("returns finite values and zero savings percentages for a zero-token workload", () => {
    const recommendations = recommendModels({
      ...workload,
      monthlyInputTokens: 0,
      monthlyOutputTokens: 0,
    });

    expect(recommendations.length).toBeGreaterThan(0);
    for (const recommendation of recommendations) {
      expect(Number.isFinite(recommendation.monthlyCost)).toBe(true);
      expect(Number.isFinite(recommendation.monthlySavings)).toBe(true);
      expect(recommendation.savingsPercentage).toBe(0);
    }
  });

  it("throws a clear error for an unknown current model ID", () => {
    expect(() => recommendModels({ ...workload, modelId: "unknown-model" })).toThrow(
      "Unknown model ID: unknown-model"
    );
  });

  it("rejects invalid token counts", () => {
    expect(() =>
      recommendModels({ ...workload, monthlyInputTokens: -1 })
    ).toThrow("Token counts must be non-negative safe integers.");
    expect(() =>
      recommendModels({ ...workload, monthlyOutputTokens: 1.5 })
    ).toThrow("Token counts must be non-negative safe integers.");
  });
});
