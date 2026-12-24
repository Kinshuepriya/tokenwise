import { describe, expect, it, vi } from "vitest";
import * as costEngine from "./cost-engine";
import * as pricingCatalog from "./pricing-catalog";
import {
  analyzeCatalogWorkload,
  calculateCatalogCost,
  calculateCatalogCostWithBatch,
} from "./catalog-costing";
import type { ModelPricing } from "./pricing-catalog";

function modelWithoutCachedPricing(model: ModelPricing): ModelPricing {
  return {
    id: model.id,
    provider: model.provider,
    name: model.name,
    pricingNotes: model.pricingNotes,
    inputPrice: model.inputPrice,
    outputPrice: model.outputPrice,
    currency: model.currency,
    unit: model.unit,
    pricingTier: model.pricingTier,
    sourceUrl: model.sourceUrl,
    verifiedAt: model.verifiedAt,
  };
}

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

  it("matches standard pricing at 0% batch eligibility", () => {
    expect(
      calculateCatalogCostWithBatch("gpt-6.2-sol", 1_000_000, 500_000, 200_000)
    ).toBe(calculateCatalogCost("gpt-6.2-sol", 1_000_000, 500_000, 200_000));
  });

  it("calculates the full workload at 100% batch eligibility", () => {
    expect(
      calculateCatalogCostWithBatch(
        "gpt-6.2-sol",
        1_000_000,
        500_000,
        200_000,
        100
      )
    ).toBe(3.31);
  });

  it("combines standard and batch costs at 50% eligibility", () => {
    expect(
      calculateCatalogCostWithBatch(
        "gpt-6.2-sol",
        1_000_000,
        500_000,
        200_000,
        50
      )
    ).toBe(4.965);
  });

  it("splits cached input tokens proportionally", () => {
    expect(
      calculateCatalogCostWithBatch(
        "gpt-6.2-sol",
        1_000_000,
        500_000,
        200_000,
        25
      )
    ).toBeCloseTo(5.7925, 10);
  });

  it.each([-1, 101, Number.NaN, Number.POSITIVE_INFINITY])(
    "rejects batch eligibility %s",
    (percentage) => {
      expect(() =>
        calculateCatalogCostWithBatch("gpt-6.2-sol", 100, 100, 0, percentage)
      ).toThrow("Batch-eligible percentage must be between 0 and 100.");
    }
  );

  it("rejects an unknown model ID for batch cost calculation", () => {
    expect(() =>
      calculateCatalogCostWithBatch("unknown-model", 100, 100, 0, 50)
    ).toThrow("Unknown model ID: unknown-model");
  });

  it.each([
    [1.5, 0, 0],
    [-1, 0, 0],
    [Number.MAX_SAFE_INTEGER + 1, 0, 0],
    [0, 1.5, 0],
    [0, -1, 0],
    [0, Number.MAX_SAFE_INTEGER + 1, 0],
    [0, 0, 1.5],
    [0, 0, -1],
    [0, 0, Number.MAX_SAFE_INTEGER + 1],
  ])("rejects invalid token counts (%s, %s, %s)", (input, output, cached) => {
    expect(() =>
      calculateCatalogCostWithBatch("gpt-6.2-sol", input, output, cached, 50)
    ).toThrow("Token counts must be non-negative safe integers.");
  });

  it("rejects cached input tokens greater than total input tokens", () => {
    expect(() =>
      calculateCatalogCostWithBatch("gpt-6.2-sol", 100, 100, 101, 50)
    ).toThrow("Cached input tokens cannot exceed total input tokens.");
  });

  it("rejects positive batch eligibility when the model has no batch pricing", () => {
    const model = pricingCatalog.getModelById("gpt-6.2-sol");
    expect(model).toBeDefined();
    if (!model) return;

    const lookupSpy = vi.spyOn(pricingCatalog, "getModelById").mockReturnValue({
      ...model,
      batchInputPrice: undefined,
      batchOutputPrice: undefined,
      batchCachedInputPrice: undefined,
    });

    try {
      expect(() =>
        calculateCatalogCostWithBatch(model.id, 100, 100, 0, 50)
      ).toThrow("Batch pricing requires batch input and output prices.");
    } finally {
      lookupSpy.mockRestore();
    }
  });

  it("analyzes a workload using two catalogue model IDs", () => {
    const result = analyzeCatalogWorkload(
      {
        modelId: "gpt-6.2-sol",
        monthlyInputTokens: 1_000_000,
        monthlyCachedInputTokens: 200_000,
        monthlyOutputTokens: 500_000,
      },
      "mistral-large"
    );

    expect(result).toEqual({
      currentCost: 6.62,
      optimizedCost: 1.624,
      monthlySavings: 4.996,
      savingsPercentage: (4.996 / 6.62) * 100,
    });
  });

  it("allows cached usage when both selected models have cached pricing", () => {
    expect(() =>
      analyzeCatalogWorkload(
        {
          modelId: "gpt-6.2-sol",
          monthlyInputTokens: 1_000,
          monthlyCachedInputTokens: 100,
          monthlyOutputTokens: 1_000,
        },
        "mistral-large"
      )
    ).not.toThrow();
  });

  it("matches direct cost-engine workload analysis", () => {
    const workload = {
      modelId: "gpt-6.2-sol",
      monthlyInputTokens: 1_000_000,
      monthlyCachedInputTokens: 200_000,
      monthlyOutputTokens: 500_000,
    };
    const originalModel = pricingCatalog.getModelById(workload.modelId);
    const optimizedModel = pricingCatalog.getModelById("mistral-large");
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

    const modelWithoutCachedPrice = modelWithoutCachedPricing(model);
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

  it("rejects cached usage when the current model has no cached price", () => {
    const currentModel = pricingCatalog.getModelById("gpt-6.2-sol");
    const optimizedModel = pricingCatalog.getModelById("mistral-large");
    expect(currentModel).toBeDefined();
    expect(optimizedModel).toBeDefined();
    if (!currentModel || !optimizedModel) return;

    const currentWithoutCache = modelWithoutCachedPricing(currentModel);
    const lookupSpy = vi
      .spyOn(pricingCatalog, "getModelById")
      .mockImplementation((id) =>
        id === currentModel.id ? currentWithoutCache : optimizedModel
      );

    try {
      expect(() =>
        analyzeCatalogWorkload(
          {
            modelId: currentModel.id,
            monthlyInputTokens: 100,
            monthlyCachedInputTokens: 10,
            monthlyOutputTokens: 100,
          },
          optimizedModel.id
        )
      ).toThrow('Current model "GPT-6.2 Sol" does not support cached-input pricing.');
    } finally {
      lookupSpy.mockRestore();
    }
  });

  it("rejects cached usage when the optimized model has no cached price", () => {
    const currentModel = pricingCatalog.getModelById("gpt-6.2-sol");
    const optimizedModel = pricingCatalog.getModelById("mistral-large");
    expect(currentModel).toBeDefined();
    expect(optimizedModel).toBeDefined();
    if (!currentModel || !optimizedModel) return;

    const optimizedWithoutCache = modelWithoutCachedPricing(optimizedModel);
    const lookupSpy = vi
      .spyOn(pricingCatalog, "getModelById")
      .mockImplementation((id) =>
        id === optimizedModel.id ? optimizedWithoutCache : currentModel
      );

    try {
      expect(() =>
        analyzeCatalogWorkload(
          {
            modelId: currentModel.id,
            monthlyInputTokens: 100,
            monthlyCachedInputTokens: 10,
            monthlyOutputTokens: 100,
          },
          optimizedModel.id
        )
      ).toThrow('Optimized model "Mistral Large 4" does not support cached-input pricing.');
    } finally {
      lookupSpy.mockRestore();
    }
  });

  it("identifies both models when neither has cached pricing", () => {
    const currentModel = pricingCatalog.getModelById("gpt-6.2-sol");
    const optimizedModel = pricingCatalog.getModelById("mistral-large");
    expect(currentModel).toBeDefined();
    expect(optimizedModel).toBeDefined();
    if (!currentModel || !optimizedModel) return;

    const currentWithoutCache = modelWithoutCachedPricing(currentModel);
    const optimizedWithoutCache = modelWithoutCachedPricing(optimizedModel);
    const lookupSpy = vi
      .spyOn(pricingCatalog, "getModelById")
      .mockImplementation((id) =>
        id === currentModel.id ? currentWithoutCache : optimizedWithoutCache
      );

    try {
      expect(() =>
        analyzeCatalogWorkload(
          {
            modelId: currentModel.id,
            monthlyInputTokens: 100,
            monthlyCachedInputTokens: 10,
            monthlyOutputTokens: 100,
          },
          optimizedModel.id
        )
      ).toThrow(
        'Current model "GPT-6.2 Sol" and Optimized model "Mistral Large 4" do not support cached-input pricing.'
      );
    } finally {
      lookupSpy.mockRestore();
    }
  });

  it("allows zero cached usage when neither model has cached pricing", () => {
    const currentModel = pricingCatalog.getModelById("gpt-6.2-sol");
    const optimizedModel = pricingCatalog.getModelById("mistral-large");
    expect(currentModel).toBeDefined();
    expect(optimizedModel).toBeDefined();
    if (!currentModel || !optimizedModel) return;

    const currentWithoutCache = modelWithoutCachedPricing(currentModel);
    const optimizedWithoutCache = modelWithoutCachedPricing(optimizedModel);
    const lookupSpy = vi
      .spyOn(pricingCatalog, "getModelById")
      .mockImplementation((id) =>
        id === currentModel.id ? currentWithoutCache : optimizedWithoutCache
      );

    try {
      expect(
        analyzeCatalogWorkload(
          {
            modelId: currentModel.id,
            monthlyInputTokens: 100,
            monthlyCachedInputTokens: 0,
            monthlyOutputTokens: 100,
          },
          optimizedModel.id
        )
      ).toHaveProperty("currentCost");
    } finally {
      lookupSpy.mockRestore();
    }
  });
});
