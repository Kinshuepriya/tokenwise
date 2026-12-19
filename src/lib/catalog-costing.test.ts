import { describe, expect, it, vi } from "vitest";
import * as costEngine from "./cost-engine";
import * as pricingCatalog from "./pricing-catalog";
import {
  analyzeCatalogWorkload,
  calculateCatalogCost,
} from "./catalog-costing";

describe("Catalogue cost adapter", () => {
  it("calculates cost using a valid catalogue model ID", () => {
    const model = pricingCatalog.getModelById("gpt-6.2-sol");
    expect(model).toBeDefined();
    if (!model) return;

    expect(calculateCatalogCost(model.id, 1_000_000, 1_000_000)).toBe(
      costEngine.calculateCost(1_000_000, 1_000_000, model)
    );
  });

  it("calculates cost with cached input tokens", () => {
    const model = pricingCatalog.getModelById("gpt-6.2-sol");
    expect(model).toBeDefined();
    if (!model) return;

    expect(
      calculateCatalogCost(model.id, 1_000_000, 0, 400_000)
    ).toBe(costEngine.calculateCost(1_000_000, 0, model, 400_000));
  });

  it("rejects an unknown model ID for cost calculation", () => {
    expect(() => calculateCatalogCost("unknown-model", 100, 100)).toThrow(
      "Unknown model ID: unknown-model"
    );
  });

  it("analyzes a workload using two catalogue model IDs", () => {
    const result = analyzeCatalogWorkload(
      {
        modelId: "gpt-6.2-sol",
        monthlyInputTokens: 1_000_000,
        monthlyCachedInputTokens: 200_000,
        monthlyOutputTokens: 500_000,
      },
      "mistral-large-4"
    );

    expect(result).toEqual({
      currentCost: 6.62,
      optimizedCost: 1.624,
      monthlySavings: 4.996,
      savingsPercentage: (4.996 / 6.62) * 100,
    });
  });

  it("matches direct cost-engine workload analysis", () => {
    const workload = {
      modelId: "gpt-6.2-sol",
      monthlyInputTokens: 1_000_000,
      monthlyCachedInputTokens: 200_000,
      monthlyOutputTokens: 500_000,
    };
    const originalModel = pricingCatalog.getModelById(workload.modelId);
    const optimizedModel = pricingCatalog.getModelById("mistral-large-4");
    expect(originalModel).toBeDefined();
    expect(optimizedModel).toBeDefined();
    if (!originalModel || !optimizedModel) return;

    expect(analyzeCatalogWorkload(workload, optimizedModel.id)).toEqual(
      costEngine.analyzeWorkload(
        {
          model: originalModel,
          monthlyInputTokens: workload.monthlyInputTokens,
          monthlyCachedInputTokens: workload.monthlyCachedInputTokens,
          monthlyOutputTokens: workload.monthlyOutputTokens,
        },
        optimizedModel
      )
    );
  });

  it("rejects an unknown optimized model ID", () => {
    expect(() =>
      analyzeCatalogWorkload(
        {
          modelId: "gpt-6.2-sol",
          monthlyInputTokens: 100,
          monthlyOutputTokens: 100,
        },
        "unknown-model"
      )
    ).toThrow("Unknown model ID: unknown-model");
  });

  it("rejects an unknown workload model ID", () => {
    expect(() =>
      analyzeCatalogWorkload(
        {
          modelId: "unknown-model",
          monthlyInputTokens: 100,
          monthlyOutputTokens: 100,
        },
        "gpt-6.2-sol"
      )
    ).toThrow("Unknown model ID: unknown-model");
  });

  it("rejects cached usage when a resolved model has no cached price", () => {
    const model = pricingCatalog.getModelById("gpt-6.2-sol");
    expect(model).toBeDefined();
    if (!model) return;

    const { cachedInputPrice: _cachedInputPrice, ...modelWithoutCachedPrice } =
      model;
    const lookupSpy = vi
      .spyOn(pricingCatalog, "getModelById")
      .mockReturnValue(modelWithoutCachedPrice);

    try {
      expect(() => calculateCatalogCost(model.id, 100, 0, 10)).toThrow(
        "Cached input tokens require a cached input price."
      );
    } finally {
      lookupSpy.mockRestore();
    }
  });
});
