import { describe, expect, it } from "vitest";
import type { CatalogWorkload } from "./catalog-costing";
import { routeWorkload, type RoutingRequest } from "./model-routing";

const baseWorkload: CatalogWorkload = {
  modelId: "gpt-6.2-sol",
  monthlyInputTokens: 1_000_000,
  monthlyOutputTokens: 1_000_000,
};

const allModelIds = [
  "gpt-6.2-sol",
  "claude-sonnet-5-5",
  "gemini-4-carbon",
  "mistral-large-4",
  "mistral-small-4",
];

function route(overrides: Partial<RoutingRequest> = {}) {
  return routeWorkload({
    workload: baseWorkload,
    taskCategory: "coding",
    complexity: "low",
    eligibleModelIds: allModelIds,
    ...overrides,
  });
}

describe("Model routing", () => {
  it("selects the cheapest eligible model", () => {
    const result = route({
      eligibleModelIds: ["gpt-6.2-sol", "mistral-large-4", "mistral-small-4"],
    });

    expect(result.status).toBe("routed");
    expect(result.selectedModelId).toBe("mistral-small-4");
    expect(result.selectedModelName).toBe("Mistral Small 4");
    expect(result.estimatedMonthlyCost).toBe(0.75);
  });

  it("excludes more expensive eligible models", () => {
    const result = route({
      eligibleModelIds: ["gemini-4-carbon", "gpt-6.2-sol"],
    });

    expect(result.selectedModelId).toBe("gpt-6.2-sol");
    expect(result.estimatedMonthlyCost).toBe(12);
  });

  it("preserves task category and complexity metadata", () => {
    const result = route({
      taskCategory: "coding",
      complexity: "high",
    });

    expect(result.taskCategory).toBe("coding");
    expect(result.complexity).toBe("high");
  });

  it("respects a maximum monthly cost budget", () => {
    const result = route({
      eligibleModelIds: ["mistral-small-4", "mistral-large-4"],
      maxMonthlyCost: 1,
    });

    expect(result.status).toBe("routed");
    expect(result.selectedModelId).toBe("mistral-small-4");
    expect(result.estimatedMonthlyCost).toBe(0.75);
    expect(result.consideredModelIds).toEqual([
      "mistral-large-4",
      "mistral-small-4",
    ]);
    expect(result.excludedModelIds).toEqual(["mistral-large-4"]);
  });

  it("returns no_match when the budget is too restrictive", () => {
    const result = route({
      eligibleModelIds: ["mistral-small-4", "mistral-large-4"],
      maxMonthlyCost: 0.5,
    });

    expect(result.status).toBe("no_match");
    expect(result.selectedModelId).toBeNull();
    expect(result.selectedModelName).toBeNull();
    expect(result.estimatedMonthlyCost).toBeNull();
    expect(result.explanation).toContain("monthly budget");
    expect(result.consideredModelIds).toEqual([
      "mistral-large-4",
      "mistral-small-4",
    ]);
    expect(result.excludedModelIds).toEqual([
      "mistral-large-4",
      "mistral-small-4",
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
      eligibleModelIds: ["mistral-small-4", "gpt-6.2-sol"],
    });

    expect(result.status).toBe("routed");
    expect(result.selectedModelId).toBe("gpt-6.2-sol");
    expect(result.consideredModelIds).toEqual(["gpt-6.2-sol"]);
    expect(result.excludedModelIds).toEqual(["mistral-small-4"]);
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
      eligibleModelIds: ["claude-sonnet-5-5", "gpt-6.2-sol"],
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
      taskCategory: "classification",
      eligibleModelIds: ["gpt-6.2-sol", "mistral-large-4"],
    });

    expect(result.status).toBe("no_match");
    expect(result.selectedModelId).toBeNull();
    expect(result.consideredModelIds).toEqual([]);
    expect(result.excludedModelIds).toEqual([
      "gpt-6.2-sol",
      "mistral-large-4",
    ]);
    expect(result.explanation).toContain(
      "lacked documented evidence for classification",
    );
  });

  it("routes reasoning tasks only to models with documented reasoning evidence", () => {
    const result = route({
      taskCategory: "reasoning",
      eligibleModelIds: [
        "gpt-6.2-sol",
        "mistral-large-4",
        "mistral-small-4",
      ],
    });

    expect(result.status).toBe("routed");
    expect(result.selectedModelId).toBe("mistral-small-4");
    expect(result.consideredModelIds).toEqual([
      "mistral-large-4",
      "mistral-small-4",
    ]);
    expect(result.excludedModelIds).toEqual(["gpt-6.2-sol"]);
  });

  it("does not claim that complexity levels have been benchmarked", () => {
    const result = route({
      taskCategory: "coding",
      complexity: "high",
    });

    expect(result.status).toBe("routed");
    expect(result.explanation).toContain(
      "has not been benchmarked",
    );
  });
});
