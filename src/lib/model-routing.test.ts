import { describe, expect, it } from "vitest";
import type { CatalogWorkload } from "./catalog-costing";
import { routeWorkload, type RoutingRequest } from "./model-routing";
import { pricingCatalog } from "./pricing-catalog";

const baseWorkload: CatalogWorkload = {
  modelId: "gpt-6.2-sol",
  monthlyInputTokens: 1_000_000,
  monthlyOutputTokens: 1_000_000,
};

const allModelIds = [
  "gpt-6.2-sol",
  "claude-sonnet-5-6",
  "gemini-4-carbon",
  "mistral-large",
  "mistral-small-2603",
];

function route(overrides: Partial<RoutingRequest> = {}) {
  return routeWorkload({
    workload: baseWorkload,
    taskCategory: "code_generation",
    complexity: "low",
    eligibleModelIds: allModelIds,
    ...overrides,
  });
}

describe("Model routing", () => {
  it("selects the cheapest eligible model", () => {
    const result = route({
      eligibleModelIds: ["gpt-6.2-sol", "mistral-large", "mistral-small-2603"],
    });

    expect(result.status).toBe("routed");
    expect(result.selectedModelId).toBe("mistral-small-2603");
    expect(result.selectedModelName).toBe("Mistral Small 4");
    expect(result.estimatedMonthlyCost).toBe(0.75);
  });

  it("defaults omitted batch eligibility to the same result as 0%", () => {
    expect(route()).toEqual(route({ batchEligiblePercentage: 0 }));
  });

  it("preserves existing routing results at 0% batch eligibility", () => {
    const request = {
      eligibleModelIds: ["gpt-6.2-sol", "mistral-large", "mistral-small-2603"],
    };

    expect(route({ ...request, batchEligiblePercentage: 0 })).toEqual(
      route(request)
    );
  });

  it("selects the cheapest compatible model using 100% batch pricing", () => {
    const result = route({
      eligibleModelIds: [
        "gpt-6.2-sol",
        "claude-sonnet-5-6",
        "mistral-small-2603",
      ],
      batchEligiblePercentage: 100,
    });

    expect(result.status).toBe("routed");
    expect(result.selectedModelId).toBe("gpt-6.2-sol");
    expect(result.estimatedMonthlyCost).toBe(6);
    expect(result.consideredModelIds).toEqual([
      "gpt-6.2-sol",
      "claude-sonnet-5-6",
    ]);
    expect(result.excludedModelIds).toEqual(["mistral-small-2603"]);
  });

  it("uses blended standard and batch pricing at 50% eligibility", () => {
    const result = route({
      eligibleModelIds: ["gpt-6.2-sol"],
      batchEligiblePercentage: 50,
    });

    expect(result.status).toBe("routed");
    expect(result.estimatedMonthlyCost).toBe(9);
  });

  it("excludes models without batch input and output pricing", () => {
    const result = route({
      eligibleModelIds: ["gpt-6.2-sol", "mistral-small-2603"],
      batchEligiblePercentage: 50,
    });

    expect(result.selectedModelId).toBe("gpt-6.2-sol");
    expect(result.excludedModelIds).toEqual(["mistral-small-2603"]);
    expect(result.explanation).toContain(
      "1 model(s) were excluded because batch input and output pricing is unsupported."
    );
  });

  it("explains missing batch pricing when no model matches", () => {
    const result = route({
      eligibleModelIds: ["mistral-small-2603"],
      batchEligiblePercentage: 50,
    });

    expect(result.status).toBe("no_match");
    expect(result.explanation).toContain(
      "1 eligible model(s) lacked batch input and output pricing"
    );
  });

  it("requires batch cached-input pricing for cached workloads", () => {
    const model = pricingCatalog.find(({ id }) => id === "gpt-6.2-sol");
    expect(model).toBeDefined();
    if (!model) return;

    const originalBatchCachedPrice = model.batchCachedInputPrice;
    model.batchCachedInputPrice = undefined;
    try {
      const result = route({
        workload: { ...baseWorkload, monthlyCachedInputTokens: 200_000 },
        eligibleModelIds: [model.id],
        batchEligiblePercentage: 100,
      });

      expect(result.status).toBe("no_match");
      expect(result.excludedModelIds).toEqual([model.id]);
      expect(result.explanation).toContain(
        "1 eligible model(s) lacked batch cached-input pricing"
      );
    } finally {
      model.batchCachedInputPrice = originalBatchCachedPrice;
    }
  });

  it.each([-1, 101, Number.NaN, Number.POSITIVE_INFINITY])(
    "rejects invalid batch eligibility %s",
    (percentage) => {
      expect(() => route({ batchEligiblePercentage: percentage })).toThrow(
        "Invalid batch eligibility: batchEligiblePercentage must be a finite number between 0 and 100."
      );
    }
  );

  it("excludes more expensive eligible models", () => {
    const result = route({
      eligibleModelIds: ["gemini-4-carbon", "gpt-6.2-sol"],
    });

    expect(result.selectedModelId).toBe("gpt-6.2-sol");
    expect(result.estimatedMonthlyCost).toBe(12);
  });

  it("preserves task category and complexity metadata", () => {
    const result = route({
      taskCategory: "code_generation",
      complexity: "high",
    });

    expect(result.taskCategory).toBe("code_generation");
    expect(result.complexity).toBe("high");
  });
it("does not imply complexity changes model selection without benchmarks", () => {
  const low = route({ complexity: "low" });
  const medium = route({ complexity: "medium" });
  const high = route({ complexity: "high" });

  expect(low.selectedModelId).toBe(medium.selectedModelId);
  expect(medium.selectedModelId).toBe(high.selectedModelId);

  expect(low.estimatedMonthlyCost).toBe(medium.estimatedMonthlyCost);
  expect(medium.estimatedMonthlyCost).toBe(high.estimatedMonthlyCost);
});

  it("respects a maximum monthly cost budget", () => {
    const result = route({
      eligibleModelIds: ["mistral-small-2603", "mistral-large"],
      maxMonthlyCost: 1,
    });

    expect(result.status).toBe("routed");
    expect(result.selectedModelId).toBe("mistral-small-2603");
    expect(result.estimatedMonthlyCost).toBe(0.75);
    expect(result.consideredModelIds).toEqual([
      "mistral-large",
      "mistral-small-2603",
    ]);
    expect(result.excludedModelIds).toEqual(["mistral-large"]);
  });

  it("returns no_match when the budget is too restrictive", () => {
    const result = route({
      eligibleModelIds: ["mistral-small-2603", "mistral-large"],
      maxMonthlyCost: 0.5,
    });

    expect(result.status).toBe("no_match");
    expect(result.selectedModelId).toBeNull();
    expect(result.selectedModelName).toBeNull();
    expect(result.estimatedMonthlyCost).toBeNull();
    expect(result.explanation).toContain("monthly budget");
    expect(result.consideredModelIds).toEqual([
      "mistral-large",
      "mistral-small-2603",
    ]);
    expect(result.excludedModelIds).toEqual([
      "mistral-large",
      "mistral-small-2603",
    ]);
  });

  it("returns no_match for an empty eligible model list", () => {
    const result = route({ eligibleModelIds: [] });

    expect(result.status).toBe("no_match");
    expect(result.consideredModelIds).toEqual([]);
    expect(result.excludedModelIds).toEqual([]);
    expect(result.explanation).toContain("eligible model list is empty");
  });

  it("throws for an unknown current workload model ID", () => {
    expect(() =>
      route({
        workload: { ...baseWorkload, modelId: "unknown-model" },
      })
    ).toThrow("Unknown model ID: unknown-model");
  });

  it("throws for an unknown eligible model ID", () => {
    expect(() =>
      route({ eligibleModelIds: ["gpt-6.2-sol", "unknown-model"] })
    ).toThrow("Unknown model ID: unknown-model");
  });

  it("excludes models without cached pricing when cached tokens are used", () => {
    const result = route({
      workload: {
        ...baseWorkload,
        monthlyCachedInputTokens: 400_000,
      },
      eligibleModelIds: ["mistral-small-2603", "gpt-6.2-sol"],
    });

    expect(result.status).toBe("routed");
    expect(result.selectedModelId).toBe("gpt-6.2-sol");
    expect(result.consideredModelIds).toEqual(["gpt-6.2-sol"]);
    expect(result.excludedModelIds).toEqual(["mistral-small-2603"]);
  });

  it("rejects invalid budget values", () => {
    expect(() => route({ maxMonthlyCost: -1 })).toThrow(
      "Invalid budget: maxMonthlyCost must be a non-negative finite number."
    );
    expect(() => route({ maxMonthlyCost: Number.NaN })).toThrow(
      "Invalid budget: maxMonthlyCost must be a non-negative finite number."
    );
    expect(() => route({ maxMonthlyCost: Number.POSITIVE_INFINITY })).toThrow(
      "Invalid budget: maxMonthlyCost must be a non-negative finite number."
    );
  });

  it("preserves catalogue order when monthly costs tie", () => {
    const result = route({
      workload: {
        modelId: "gpt-6.2-sol",
        monthlyInputTokens: 0,
        monthlyOutputTokens: 0,
      },
      eligibleModelIds: ["claude-sonnet-5-6", "gpt-6.2-sol"],
    });

    expect(result.status).toBe("routed");
    expect(result.selectedModelId).toBe("gpt-6.2-sol");
  });

  it("rejects invalid task categories and complexities", () => {
    expect(() =>
      route({ taskCategory: "invalid" as never })
    ).toThrow("Invalid task category: invalid");

    expect(() =>
      route({ complexity: "invalid" as never })
    ).toThrow("Invalid task complexity: invalid");
  });

  it("rejects invalid workload token counts", () => {
    expect(() =>
      route({
        workload: {
          ...baseWorkload,
          monthlyInputTokens: -1,
        },
      })
    ).toThrow("Token counts must be non-negative safe integers.");

    expect(() =>
      route({
        workload: {
          ...baseWorkload,
          monthlyCachedInputTokens: 1_000_001,
        },
      })
    ).toThrow("Cached input tokens cannot exceed total input tokens.");
  });

  it("rejects duplicate eligible model IDs", () => {
    expect(() =>
      route({ eligibleModelIds: ["gpt-6.2-sol", "gpt-6.2-sol"] })
    ).toThrow("Duplicate eligible model ID: gpt-6.2-sol");
  });
    it("excludes models without documented support for the requested task", () => {
    const result = route({
      taskCategory: "classification_extraction",
      eligibleModelIds: ["gpt-6.2-sol", "mistral-large"],
    });

    expect(result.status).toBe("no_match");
    expect(result.selectedModelId).toBeNull();
    expect(result.consideredModelIds).toEqual([]);
    expect(result.excludedModelIds).toEqual([
      "gpt-6.2-sol",
      "mistral-large",
    ]);
    expect(result.explanation).toContain(
      "lacked documented evidence for classification_extraction",
    );
  });

  it("routes agentic tasks only to models with documented agentic evidence", () => {
    const result = route({
      taskCategory: "agentic_multi_step",
      eligibleModelIds: [
        "gpt-6.2-sol",
        "claude-sonnet-5-6",
        "mistral-large",
      ],
    });

    expect(result.status).toBe("routed");
    expect(result.selectedModelId).toBe("mistral-large");
    expect(result.consideredModelIds).toEqual([
      "claude-sonnet-5-6",
      "mistral-large",
    ]);
    expect(result.excludedModelIds).toEqual(["gpt-6.2-sol"]);
  });

  it("does not claim that complexity levels have been benchmarked", () => {
    const result = route({
      taskCategory: "code_generation",
      complexity: "high",
    });

    expect(result.status).toBe("routed");
    expect(result.explanation).toContain(
      "has not been benchmarked",
    );
  });
});
