
import type { CatalogWorkload } from "./catalog-costing";
import { calculateCatalogCostWithBatch } from "./catalog-costing";
import {
  hasDocumentedTaskSupport,
} from "./model-capabilities";
import {
  getModelById,
  pricingCatalog,
} from "./pricing-catalog";
import type {
  TaskCategory,
  TaskComplexity,
} from "./workload-types";

export type { TaskCategory, TaskComplexity } from "./workload-types";

export interface RoutingRequest {
  workload: CatalogWorkload;
  taskCategory: TaskCategory;
  complexity: TaskComplexity;
  eligibleModelIds: string[];
  maxMonthlyCost?: number;
  batchEligiblePercentage?: number;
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
  "chat",
  "classification_extraction",
  "summarisation",
  "code_generation",
  "rag_qa",
  "agentic_multi_step",
];

const taskComplexities: readonly TaskComplexity[] = [
  "low",
  "medium",
  "high",
];

function validateRoutingMetadata(
  taskCategory: TaskCategory,
  complexity: TaskComplexity,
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
        "Token counts must be non-negative safe integers.",
      );
    }
  }

  if (cachedInputTokens > workload.monthlyInputTokens) {
    throw new Error(
      "Cached input tokens cannot exceed total input tokens.",
    );
  }
}

export function routeWorkload(
  request: RoutingRequest,
): RoutingResult {
  validateRoutingMetadata(
    request.taskCategory,
    request.complexity,
  );

  const batchEligiblePercentage = request.batchEligiblePercentage ?? 0;
  if (
    !Number.isFinite(batchEligiblePercentage) ||
    batchEligiblePercentage < 0 ||
    batchEligiblePercentage > 100
  ) {
    throw new Error(
      "Invalid batch eligibility: batchEligiblePercentage must be a finite number between 0 and 100.",
    );
  }

  if (
    request.maxMonthlyCost !== undefined &&
    (!Number.isFinite(request.maxMonthlyCost) ||
      request.maxMonthlyCost < 0)
  ) {
    throw new Error(
      "Invalid budget: maxMonthlyCost must be a non-negative finite number.",
    );
  }

  if (!getModelById(request.workload.modelId)) {
    throw new Error(
      `Unknown model ID: ${request.workload.modelId}`,
    );
  }

  validateTokenUsage(request.workload);

  const seenEligibleIds = new Set<string>();

  for (const modelId of request.eligibleModelIds) {
    if (seenEligibleIds.has(modelId)) {
      throw new Error(
        `Duplicate eligible model ID: ${modelId}`,
      );
    }

    seenEligibleIds.add(modelId);
  }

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
  let excludedWithoutTaskEvidence = 0;
  let excludedWithoutBatchPricing = 0;
  let excludedWithoutBatchCachedPricing = 0;

  for (const model of pricingCatalog) {
    if (!eligibleIds.has(model.id)) {
      continue;
    }

    // Require documented evidence for the requested task.
    if (
      !hasDocumentedTaskSupport(
        model.id,
        request.taskCategory,
      )
    ) {
      excludedWithoutTaskEvidence++;
      excludedModelIds.push(model.id);
      continue;
    }

    // Cached-token workloads require cached-input pricing.
    if (
      cachedInputTokens > 0 &&
      model.cachedInputPrice === undefined
    ) {
      excludedWithoutCachedPricing++;
      excludedModelIds.push(model.id);
      continue;
    }

    if (
      batchEligiblePercentage > 0 &&
      (model.batchInputPrice === undefined ||
        model.batchOutputPrice === undefined)
    ) {
      excludedWithoutBatchPricing++;
      excludedModelIds.push(model.id);
      continue;
    }

    if (
      batchEligiblePercentage > 0 &&
      cachedInputTokens > 0 &&
      model.batchCachedInputPrice === undefined
    ) {
      excludedWithoutBatchCachedPricing++;
      excludedModelIds.push(model.id);
      continue;
    }

    const monthlyCost = calculateCatalogCostWithBatch(
      model.id,
      request.workload.monthlyInputTokens,
      request.workload.monthlyOutputTokens,
      cachedInputTokens,
      batchEligiblePercentage,
    );

    consideredModelIds.push(model.id);

    if (
      request.maxMonthlyCost !== undefined &&
      monthlyCost > request.maxMonthlyCost
    ) {
      excludedForBudget++;
      excludedModelIds.push(model.id);
      continue;
    }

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
        `${selected.modelName} (${selected.modelId}) was selected as the lowest-cost model with documented support for ${request.taskCategory}, compatible cached-input pricing, and compliance with the supplied budget.` +
        (batchEligiblePercentage > 0
          ? ` Batch-eligible usage was priced at ${batchEligiblePercentage}% using compatible batch pricing.`
          : "") +
        ` Complexity is recorded as ${request.complexity}, but model suitability for this complexity level has not been benchmarked.` +
        (excludedWithoutTaskEvidence > 0
          ? ` ${excludedWithoutTaskEvidence} model(s) were excluded because documented evidence for ${request.taskCategory} was not available.`
          : "") +
        (excludedWithoutCachedPricing > 0
          ? ` ${excludedWithoutCachedPricing} model(s) were excluded because cached-input pricing is unsupported.`
          : "") +
        (excludedWithoutBatchPricing > 0
          ? ` ${excludedWithoutBatchPricing} model(s) were excluded because batch input and output pricing is unsupported.`
          : "") +
        (excludedWithoutBatchCachedPricing > 0
          ? ` ${excludedWithoutBatchCachedPricing} model(s) were excluded because batch cached-input pricing is unsupported.`
          : "") +
        (excludedForBudget > 0
          ? ` ${excludedForBudget} model(s) exceeded the monthly budget.`
          : ""),
    };
  }

  const reasons: string[] = [];

  if (excludedWithoutTaskEvidence > 0) {
    reasons.push(
      `${excludedWithoutTaskEvidence} eligible model(s) lacked documented evidence for ${request.taskCategory}`,
    );
  }

  if (excludedWithoutCachedPricing > 0) {
    reasons.push(
      `${excludedWithoutCachedPricing} eligible model(s) lacked cached-input pricing`,
    );
  }

  if (excludedWithoutBatchPricing > 0) {
    reasons.push(
      `${excludedWithoutBatchPricing} eligible model(s) lacked batch input and output pricing`,
    );
  }

  if (excludedWithoutBatchCachedPricing > 0) {
    reasons.push(
      `${excludedWithoutBatchCachedPricing} eligible model(s) lacked batch cached-input pricing`,
    );
  }

  if (excludedForBudget > 0) {
    reasons.push(
      `${excludedForBudget} eligible model(s) exceeded the monthly budget`,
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
      `No model matched the routing constraints: ${reasons.join("; ") || "no eligible models could be evaluated"}.`,
  };
}
