
import {
  calculateCost,
  calculateBatchCost,
} from "./cost-engine";

import { getModelById, pricingCatalog } from "./pricing-catalog";
import { hasDocumentedTaskSupport } from "./model-capabilities";
import { applyCommittedCapacityDiscount } from "./commitment-pricing";
import {
  recommendModels,
  type ModelRecommendation,
} from "./model-recommendations";

import {
  validateWorkloadPortfolio,
  type WorkloadPortfolio,
  type WorkloadLine,
} from "./workload-types";

export interface OptimizationSavings {
  modelDowngrade: number;
  caching: number;
  batch: number;
  committedCapacity: number;
  total: number;
}

export interface WorkloadOptimization {
  workloadId: string;
  workloadName: string;
  originalModelId: string;
  originalModelName: string;
  recommendedModelId: string;
  recommendedModelName: string;
  baselineMonthlyCost: number;
  optimizedMonthlyCost: number;
  monthlySavings: number;
  savingsPercentage: number;
  reasoning: string;
  alternatives: ModelRecommendation[];
}

export interface OptimizationResult {
  baselineMonthlyCost: number;
  baselineAnnualCost: number;
  optimizedMonthlyCost: number;
  optimizedAnnualCost: number;
  monthlySavings: number;
  annualSavings: number;
  savingsPercentage: number;
  savings: OptimizationSavings;
  workloads: WorkloadOptimization[];
}

export interface BaselineLineResult {
  workloadId: string;
  workloadName: string;
  modelId: string;
  modelName: string;
  monthlyInputTokens: number;
  monthlyOutputTokens: number;
  monthlyCost: number;
  annualCost: number;
}

export interface BaselineResult {
  lines: BaselineLineResult[];
  totalMonthlyCost: number;
  totalAnnualCost: number;
}

export interface OptimizationOptions {
  includeCommittedCapacityScenario?: boolean;
  commitmentDiscountRate?: number;
}

interface MonthlyTokenUsage {
  monthlyInputTokens: number;
  monthlyCachedInputTokens: number;
  monthlyOutputTokens: number;
}

interface OptimizedLineResult {
  workload: WorkloadLine;
  originalModelId: string;
  originalModelName: string;
  recommendedModelId: string;
  recommendedModelName: string;
  baselineMonthlyCost: number;
  optimizedMonthlyCost: number;
  modelDowngradeSavings: number;
  cachingSavings: number;
  batchSavings: number;
  committedCapacitySavings: number;
  reasoning: string;
  alternatives: ModelRecommendation[];
}

function multiplySafeIntegers(
  first: number,
  second: number,
  description: string,
): number {
  const result = first * second;

  if (!Number.isSafeInteger(result) || result < 0) {
    throw new Error(`${description} exceeds the safe integer range.`);
  }

  return result;
}

function getMonthlyTokenUsage(
  workload: WorkloadLine,
): MonthlyTokenUsage {
  const monthlyInputTokens = multiplySafeIntegers(
    workload.monthlyRequests,
    workload.averageInputTokens,
    `Monthly input tokens for "${workload.name}"`,
  );

  const monthlyOutputTokens = multiplySafeIntegers(
    workload.monthlyRequests,
    workload.averageOutputTokens,
    `Monthly output tokens for "${workload.name}"`,
  );

  const monthlyCachedInputTokens = Math.round(
    monthlyInputTokens * (workload.cachedInputPercentage / 100),
  );

  if (!Number.isSafeInteger(monthlyCachedInputTokens)) {
    throw new Error(
      `Monthly cached input tokens for "${workload.name}" exceed the safe integer range.`,
    );
  }

  return {
    monthlyInputTokens,
    monthlyCachedInputTokens,
    monthlyOutputTokens,
  };
}

function calculateCostForUsage(
  modelId: string,
  usage: MonthlyTokenUsage,
): number {
  const model = getModelById(modelId);

  if (!model) {
    throw new Error(`Unknown model ID: ${modelId}`);
  }

  return calculateCost(
    usage.monthlyInputTokens,
    usage.monthlyOutputTokens,
    model,
  );
}

export function calculateBaselineCost(
  portfolio: WorkloadPortfolio,
): BaselineResult {
  validateWorkloadPortfolio(portfolio);

  const lines = portfolio.workloads.map((workload) => {
    const model = getModelById(workload.modelId);

    if (!model) {
      throw new Error(`Unknown model ID: ${workload.modelId}`);
    }

    const usage = getMonthlyTokenUsage(workload);

    const monthlyCost = calculateCost(
      usage.monthlyInputTokens,
      usage.monthlyOutputTokens,
      model,
    );

    const annualCost = monthlyCost * 12;

    if (!Number.isFinite(annualCost)) {
      throw new Error(
        `Annual cost for "${workload.name}" is not finite.`,
      );
    }

    return {
      workloadId: workload.id,
      workloadName: workload.name,
      modelId: model.id,
      modelName: model.name,
      monthlyInputTokens: usage.monthlyInputTokens,
      monthlyOutputTokens: usage.monthlyOutputTokens,
      monthlyCost,
      annualCost,
    };
  });

  const totalMonthlyCost = lines.reduce(
    (total, line) => total + line.monthlyCost,
    0,
  );

  const totalAnnualCost = totalMonthlyCost * 12;

  if (
    !Number.isFinite(totalMonthlyCost) ||
    !Number.isFinite(totalAnnualCost)
  ) {
    throw new Error("Baseline portfolio cost is not finite.");
  }

  return {
    lines,
    totalMonthlyCost,
    totalAnnualCost,
  };
}

function optimizeWorkload(
  workload: WorkloadLine,
  options: OptimizationOptions,
): OptimizedLineResult {
  const originalModel = getModelById(workload.modelId);

  if (!originalModel) {
    throw new Error(`Unknown model ID: ${workload.modelId}`);
  }

  const usage = getMonthlyTokenUsage(workload);

  // Alternatives are ranked by standard model pricing only.
  // Optimization discounts remain separate in the portfolio result.
  const alternatives = hasDocumentedTaskSupport(
    originalModel.id,
    workload.taskCategory,
  )
    ? recommendModels(
        {
          modelId: originalModel.id,
          monthlyInputTokens: usage.monthlyInputTokens,
          monthlyCachedInputTokens: 0,
          monthlyOutputTokens: usage.monthlyOutputTokens,
        },
        { taskCategory: workload.taskCategory },
      )
        .filter((recommendation) => !recommendation.isCurrentModel)
        .slice(0, 3)
    : [];

  const baselineMonthlyCost = calculateCostForUsage(
    originalModel.id,
    usage,
  );

  // Stage 1: Select a cheaper model using documented task support and
  // standard monthly costs. Quality benchmarks are not currently available.
  let recommendedModel = originalModel;
  let modelDowngradeSavings = 0;
  let modelSelectionReasoning: string;

  if (workload.qualityRequirement === "frontier") {
    modelSelectionReasoning =
      "The frontier requirement prevented automatic model substitution; the original model was retained.";
  } else {
    let selectedCost = baselineMonthlyCost;

    for (const candidate of pricingCatalog) {
      if (
        candidate.id === originalModel.id ||
        !hasDocumentedTaskSupport(candidate.id, workload.taskCategory)
      ) {
        continue;
      }

      const candidateCost = calculateCostForUsage(candidate.id, usage);

      // Only a strictly cheaper alternative can be an automatic downgrade.
      if (candidateCost < selectedCost) {
        recommendedModel = candidate;
        selectedCost = candidateCost;
      }
    }

    modelDowngradeSavings = baselineMonthlyCost - selectedCost;
    modelSelectionReasoning =
      recommendedModel.id !== originalModel.id
        ? `${recommendedModel.name} was selected because it has documented support for ${workload.taskCategory} and a lower standard monthly cost; no quality equivalence is asserted.`
        : "The original model was retained because no cheaper alternative with documented task support was established.";
  }

  const modelStandardCost = calculateCostForUsage(
    recommendedModel.id,
    usage,
  );

  // Stage 2: Apply caching if the selected model supports it.
  let effectiveCachedInputTokens = 0;
  let cachedStandardCost = modelStandardCost;
  let cachingSavings = 0;

  if (
    usage.monthlyCachedInputTokens > 0 &&
    recommendedModel.cachedInputPrice !== undefined
  ) {
    effectiveCachedInputTokens =
      usage.monthlyCachedInputTokens;

    cachedStandardCost = calculateCost(
      usage.monthlyInputTokens,
      usage.monthlyOutputTokens,
      recommendedModel,
      effectiveCachedInputTokens,
    );

    cachingSavings = modelStandardCost - cachedStandardCost;
  }

  // Stage 3: Apply batch pricing where all required prices exist.
  let finalCost = cachedStandardCost;
  let batchSavings = 0;

  const batchPercentage = workload.batchEligiblePercentage;

  const supportsBatch =
    recommendedModel.batchInputPrice !== undefined &&
    recommendedModel.batchOutputPrice !== undefined;

  const supportsBatchCaching =
    effectiveCachedInputTokens === 0 ||
    recommendedModel.batchCachedInputPrice !== undefined;

  if (
    batchPercentage > 0 &&
    supportsBatch &&
    supportsBatchCaching
  ) {
    const batchInputTokens = Math.round(
      usage.monthlyInputTokens * (batchPercentage / 100),
    );

    const batchOutputTokens = Math.round(
      usage.monthlyOutputTokens * (batchPercentage / 100),
    );

    const batchCachedInputTokens = Math.round(
      effectiveCachedInputTokens * (batchPercentage / 100),
    );

    const standardInputTokens =
      usage.monthlyInputTokens - batchInputTokens;

    const standardOutputTokens =
      usage.monthlyOutputTokens - batchOutputTokens;

    const standardCachedInputTokens =
      effectiveCachedInputTokens - batchCachedInputTokens;

    const standardCost = calculateCost(
      standardInputTokens,
      standardOutputTokens,
      recommendedModel,
      standardCachedInputTokens,
    );

    const batchCost = calculateBatchCost(
      batchInputTokens,
      batchOutputTokens,
      recommendedModel,
      batchCachedInputTokens,
    );

    finalCost = standardCost + batchCost;
    batchSavings = cachedStandardCost - finalCost;
  }

  // Stage 4: Commitment is an optional scenario, not an assumed default.
  let committedCapacitySavings = 0;

  if (options.includeCommittedCapacityScenario) {
    const commitment = applyCommittedCapacityDiscount(
      finalCost,
      options.commitmentDiscountRate,
    );

    committedCapacitySavings = commitment.monthlyDiscount;
    finalCost = commitment.committedMonthlyCost;
  }

  if (
    !Number.isFinite(finalCost) ||
    finalCost < 0
  ) {
    throw new Error(
      `Optimized cost for "${workload.name}" is invalid.`,
    );
  }

  const reasoningParts = [modelSelectionReasoning];

  if (
    workload.qualityRequirement === "good_enough" ||
    workload.qualityRequirement === "cheapest_that_works"
  ) {
    reasoningParts.push(
      "No verified quality benchmarks are available to distinguish good_enough from cheapest_that_works; selection uses documented task support and standard price evidence only, without a model-quality ranking.",
    );
  }

  if (cachingSavings > 0) {
    reasoningParts.push(
      "Caching savings were calculated using the selected model's cached-input price.",
    );
  } else if (workload.cachedInputPercentage > 0) {
    reasoningParts.push(
      "Caching savings were not applied because compatible cached-input pricing was unavailable.",
    );
  }

  if (batchSavings > 0) {
    reasoningParts.push(
      `Batch pricing was applied to ${batchPercentage}% of eligible usage.`,
    );
  } else if (batchPercentage > 0) {
    reasoningParts.push(
      "Batch savings were not applied because compatible batch pricing was unavailable.",
    );
  }

  if (committedCapacitySavings > 0) {
    reasoningParts.push(
      "Committed-capacity savings are an optional estimated scenario, not a verified provider discount.",
    );
  }

  return {
    workload,
    originalModelId: originalModel.id,
    originalModelName: originalModel.name,
    recommendedModelId: recommendedModel.id,
    recommendedModelName: recommendedModel.name,
    baselineMonthlyCost,
    optimizedMonthlyCost: finalCost,
    modelDowngradeSavings,
    cachingSavings,
    batchSavings,
    committedCapacitySavings,
    reasoning: reasoningParts.join(" "),
    alternatives,
  };
}

export function optimizePortfolio(
  portfolio: WorkloadPortfolio,
  options: OptimizationOptions = {},
): OptimizationResult {
  validateWorkloadPortfolio(portfolio);

  if (
    options.commitmentDiscountRate !== undefined &&
    (!Number.isFinite(options.commitmentDiscountRate) ||
      options.commitmentDiscountRate < 0 ||
      options.commitmentDiscountRate > 1)
  ) {
    throw new Error(
      "Commitment discount rate must be between 0 and 1.",
    );
  }

  const optimizedLines = portfolio.workloads.map((workload) =>
    optimizeWorkload(workload, options),
  );

  const baselineMonthlyCost = optimizedLines.reduce(
    (total, line) => total + line.baselineMonthlyCost,
    0,
  );

  const optimizedMonthlyCost = optimizedLines.reduce(
    (total, line) => total + line.optimizedMonthlyCost,
    0,
  );

  const savings: OptimizationSavings = {
    modelDowngrade: optimizedLines.reduce(
      (total, line) => total + line.modelDowngradeSavings,
      0,
    ),
    caching: optimizedLines.reduce(
      (total, line) => total + line.cachingSavings,
      0,
    ),
    batch: optimizedLines.reduce(
      (total, line) => total + line.batchSavings,
      0,
    ),
    committedCapacity: optimizedLines.reduce(
      (total, line) => total + line.committedCapacitySavings,
      0,
    ),
    total: 0,
  };

  savings.total =
    savings.modelDowngrade +
    savings.caching +
    savings.batch +
    savings.committedCapacity;

  const monthlySavings =
    baselineMonthlyCost - optimizedMonthlyCost;

  const annualSavings = monthlySavings * 12;
  const baselineAnnualCost = baselineMonthlyCost * 12;
  const optimizedAnnualCost = optimizedMonthlyCost * 12;

  if (
    !Number.isFinite(monthlySavings) ||
    !Number.isFinite(annualSavings) ||
    !Number.isFinite(baselineAnnualCost) ||
    !Number.isFinite(optimizedAnnualCost)
  ) {
    throw new Error(
      "Portfolio optimization produced a non-finite result.",
    );
  }

  // Verify that the savings breakdown reconciles with the actual costs.
  const reconciliationDifference = Math.abs(
    savings.total - monthlySavings,
  );

  if (reconciliationDifference > 0.000001) {
    throw new Error(
      "Optimization savings breakdown does not reconcile with total savings.",
    );
  }

  const workloads: WorkloadOptimization[] = optimizedLines.map(
    (line) => ({
      workloadId: line.workload.id,
      workloadName: line.workload.name,
      originalModelId: line.originalModelId,
      originalModelName: line.originalModelName,
      recommendedModelId: line.recommendedModelId,
      recommendedModelName: line.recommendedModelName,
      baselineMonthlyCost: line.baselineMonthlyCost,
      optimizedMonthlyCost: line.optimizedMonthlyCost,
      monthlySavings:
        line.baselineMonthlyCost - line.optimizedMonthlyCost,
      savingsPercentage:
        line.baselineMonthlyCost === 0
          ? 0
          : ((line.baselineMonthlyCost -
              line.optimizedMonthlyCost) /
              line.baselineMonthlyCost) *
            100,
      reasoning: line.reasoning,
      alternatives: line.alternatives,
    }),
  );

  return {
    baselineMonthlyCost,
    baselineAnnualCost,
    optimizedMonthlyCost,
    optimizedAnnualCost,
    monthlySavings,
    annualSavings,
    savingsPercentage:
      baselineMonthlyCost === 0
        ? 0
        : (monthlySavings / baselineMonthlyCost) * 100,
    savings,
    workloads,
  };
}
