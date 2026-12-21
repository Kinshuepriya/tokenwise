import type { CatalogWorkload } from "./catalog-costing";
import { calculateCatalogCost } from "./catalog-costing";
import { getModelById, pricingCatalog } from "./pricing-catalog";

export type TaskCategory =
  | "classification"
  | "summarisation"
  | "coding"
  | "reasoning"
  | "extraction";

export type TaskComplexity = "low" | "medium" | "high";

export interface RoutingRequest {
  workload: CatalogWorkload;
  taskCategory: TaskCategory;
  complexity: TaskComplexity;
  eligibleModelIds: string[];
  maxMonthlyCost?: number;
}

export interface RoutingResult {
  status: "routed" | "no_match";
  selectedModelId: string | null;
  selectedModelName: string | null;
  estimatedMonthlyCost: number | null;
  taskCategory: TaskCategory;
  complexity: TaskComplexity;
  consideredModelIds: string[];
  excludedModelIds: string[];
  explanation: string;
}

const taskCategories: readonly TaskCategory[] = [
  "classification",
  "summarisation",
  "coding",
  "reasoning",
  "extraction",
];

const taskComplexities: readonly TaskComplexity[] = [
  "low",
  "medium",
  "high",
];

function validateRoutingMetadata(
  taskCategory: TaskCategory,
  complexity: TaskComplexity
): void {
  if (!taskCategories.includes(taskCategory)) {
    throw new Error(`Invalid task category: ${String(taskCategory)}`);
  }

  if (!taskComplexities.includes(complexity)) {
    throw new Error(`Invalid task complexity: ${String(complexity)}`);
  }
}

function validateTokenUsage(workload: CatalogWorkload): void {
  const cachedInputTokens = workload.monthlyCachedInputTokens ?? 0;

  const tokenCounts = [
    workload.monthlyInputTokens,
    workload.monthlyOutputTokens,
    cachedInputTokens,
  ];

  for (const tokens of tokenCounts) {
    if (!Number.isSafeInteger(tokens) || tokens < 0) {
      throw new Error(
        "Token counts must be non-negative safe integers."
      );
    }
  }

  if (cachedInputTokens > workload.monthlyInputTokens) {
    throw new Error(
      "Cached input tokens cannot exceed total input tokens."
    );
  }
}

export function routeWorkload(
  request: RoutingRequest
): RoutingResult {
  validateRoutingMetadata(
    request.taskCategory,
    request.complexity
  );

  if (
    request.maxMonthlyCost !== undefined &&
    (!Number.isFinite(request.maxMonthlyCost) ||
      request.maxMonthlyCost < 0)
  ) {
    throw new Error(
      "Invalid budget: maxMonthlyCost must be a non-negative finite number."
    );
  }

  if (!getModelById(request.workload.modelId)) {
    throw new Error(
      `Unknown model ID: ${request.workload.modelId}`
    );
  }

  validateTokenUsage(request.workload);

  // Reject duplicate eligible model IDs.
  const seenEligibleIds = new Set<string>();

  for (const modelId of request.eligibleModelIds) {
    if (seenEligibleIds.has(modelId)) {
      throw new Error(
        `Duplicate eligible model ID: ${modelId}`
      );
    }

    seenEligibleIds.add(modelId);
  }

  // Handle an empty eligible model list.
  if (request.eligibleModelIds.length === 0) {
    return {
      status: "no_match",
      selectedModelId: null,
      selectedModelName: null,
      estimatedMonthlyCost: null,
      taskCategory: request.taskCategory,
      complexity: request.complexity,
      consideredModelIds: [],
      excludedModelIds: [],
      explanation:
        "No models can be selected because the eligible model list is empty.",
    };
  }

  // Validate all eligible model IDs.
  const eligibleIds = new Set(request.eligibleModelIds);

  for (const modelId of request.eligibleModelIds) {
    if (!getModelById(modelId)) {
      throw new Error(`Unknown model ID: ${modelId}`);
    }
  }

  const cachedInputTokens =
    request.workload.monthlyCachedInputTokens ?? 0;

  const consideredModelIds: string[] = [];
  const excludedModelIds: string[] = [];

  let selected: {
    modelId: string;
    modelName: string;
    monthlyCost: number;
  } | null = null;

  let excludedForBudget = 0;
  let excludedWithoutCachedPricing = 0;

  // Iterate through the catalogue to preserve its ordering
  // when two or more models have identical costs.
  for (const model of pricingCatalog) {
    if (!eligibleIds.has(model.id)) {
      continue;
    }

    // Exclude models without cached-input pricing.
    if (
      cachedInputTokens > 0 &&
      model.cachedInputPrice === undefined
    ) {
      excludedWithoutCachedPricing++;
      excludedModelIds.push(model.id);
      continue;
    }

    // Reuse the existing catalogue cost engine.
    const monthlyCost = calculateCatalogCost(
      model.id,
      request.workload.monthlyInputTokens,
      request.workload.monthlyOutputTokens,
      cachedInputTokens
    );

    consideredModelIds.push(model.id);

    // Enforce the monthly budget.
    if (
      request.maxMonthlyCost !== undefined &&
      monthlyCost > request.maxMonthlyCost
    ) {
      excludedForBudget++;
      excludedModelIds.push(model.id);
      continue;
    }

    // Select the lowest-cost eligible model.
    // Strictly less-than preserves catalogue order on ties.
    if (
      selected === null ||
      monthlyCost < selected.monthlyCost
    ) {
      selected = {
        modelId: model.id,
        modelName: model.name,
        monthlyCost,
      };
    }
  }

  // Return successful routing result.
  if (selected !== null) {
    return {
      status: "routed",
      selectedModelId: selected.modelId,
      selectedModelName: selected.modelName,
      estimatedMonthlyCost: selected.monthlyCost,
      taskCategory: request.taskCategory,
      complexity: request.complexity,
      consideredModelIds,
      excludedModelIds,
      explanation:
        `${selected.modelName} (${selected.modelId}) was selected as the lowest-cost model satisfying the supplied eligibility, cached-pricing, and budget constraints. Task metadata: ${request.taskCategory}, ${request.complexity} complexity.` +
        (excludedModelIds.length > 0
          ? ` Excluded eligible models: ${excludedModelIds.join(", ")}.`
          : ""),
    };
  }

  // Explain why no model could be selected.
  const reasons: string[] = [];

  if (excludedWithoutCachedPricing > 0) {
    reasons.push(
      `${excludedWithoutCachedPricing} eligible model(s) were excluded because cached-input pricing is unsupported`
    );
  }

  if (excludedForBudget > 0) {
    reasons.push(
      `No model matched because ${excludedForBudget} eligible model(s) exceed the monthly budget`
    );
  }

  if (
    consideredModelIds.length === 0 &&
    reasons.length === 0
  ) {
    reasons.push(
      "no eligible models are present in the catalogue"
    );
  }

  return {
    status: "no_match",
    selectedModelId: null,
    selectedModelName: null,
    estimatedMonthlyCost: null,
    taskCategory: request.taskCategory,
    complexity: request.complexity,
    consideredModelIds,
    excludedModelIds,
    explanation:
      `No model matched the routing constraints: ${reasons.join("; ")}.`,
  };
}