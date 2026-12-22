
import type { CatalogWorkload } from "./catalog-costing";
import { calculateCatalogCostWithBatch } from "./catalog-costing";
import {
  getModelById,
  pricingCatalog,
} from "./pricing-catalog";
import {
  hasDocumentedTaskSupport,
  getCapabilityProfile,
} from "./model-capabilities";
import type { TaskCategory } from "./workload-types";

export interface RecommendationOptions {
  taskCategory: TaskCategory;
  batchEligiblePercentage?: number;
  maxMonthlyCost?: number;
}

export interface ModelRecommendation {
  modelId: string;
  modelName: string;
  provider: string;
  monthlyCost: number;
  monthlySavings: number;
  savingsPercentage: number;
  isCurrentModel: boolean;
  evidenceSummary: string;
  sourceUrl: string;
  verifiedAt: string;
}

export function recommendModels(
  workload: CatalogWorkload,
  options: RecommendationOptions
): ModelRecommendation[] {
  const currentModel = getModelById(workload.modelId);

  if (!currentModel) {
    throw new Error(`Unknown model ID: ${workload.modelId}`);
  }

  const batchPercentage = options.batchEligiblePercentage ?? 0;
  const cachedTokens = workload.monthlyCachedInputTokens ?? 0;

  if (
    !Number.isFinite(batchPercentage) ||
    batchPercentage < 0 ||
    batchPercentage > 100
  ) {
    throw new Error(
      "Batch-eligible percentage must be between 0 and 100."
    );
  }

  if (
    options.maxMonthlyCost !== undefined &&
    (!Number.isFinite(options.maxMonthlyCost) ||
      options.maxMonthlyCost < 0)
  ) {
    throw new Error("Maximum monthly cost must be non-negative.");
  }

  const currentProfile = getCapabilityProfile(workload.modelId);
  const currentEvidence = currentProfile?.capabilities.find(
    (capability) => capability.task === options.taskCategory
  );

  if (!currentEvidence) {
    throw new Error(
      `The current model has no documented support for task category: ${options.taskCategory}.`
    );
  }

  const currentCost = calculateCatalogCostWithBatch(
    workload.modelId,
    workload.monthlyInputTokens,
    workload.monthlyOutputTokens,
    cachedTokens,
    batchPercentage
  );

  const ranked = pricingCatalog
    .map((model, catalogueIndex) => {
      if (!hasDocumentedTaskSupport(model.id, options.taskCategory)) {
        return null;
      }

      if (
        cachedTokens > 0 &&
        model.cachedInputPrice === undefined
      ) {
        return null;
      }

      if (
        batchPercentage > 0 &&
        (
          model.batchInputPrice === undefined ||
          model.batchOutputPrice === undefined ||
          (cachedTokens > 0 &&
            model.batchCachedInputPrice === undefined)
        )
      ) {
        return null;
      }

      const evidence = getCapabilityProfile(model.id)?.capabilities.find(
        (capability) => capability.task === options.taskCategory
      );

      if (!evidence) return null;

      const monthlyCost = calculateCatalogCostWithBatch(
        model.id,
        workload.monthlyInputTokens,
        workload.monthlyOutputTokens,
        cachedTokens,
        batchPercentage
      );

      if (
        options.maxMonthlyCost !== undefined &&
        monthlyCost > options.maxMonthlyCost
      ) {
        return null;
      }

      const monthlySavings = currentCost - monthlyCost;

      return {
        catalogueIndex,
        recommendation: {
          modelId: model.id,
          modelName: model.name,
          provider: model.provider,
          monthlyCost,
          monthlySavings,
          savingsPercentage:
            currentCost === 0
              ? 0
              : (monthlySavings / currentCost) * 100,
          isCurrentModel: model.id === workload.modelId,
          evidenceSummary: evidence.evidenceSummary,
          sourceUrl: evidence.sourceUrl,
          verifiedAt: getCapabilityProfile(model.id)!.verifiedAt,
        } satisfies ModelRecommendation,
      };
    })
    .filter(
      (
        candidate
      ): candidate is {
        catalogueIndex: number;
        recommendation: ModelRecommendation;
      } => candidate !== null
    )
    .sort(
      (left, right) =>
        left.recommendation.monthlyCost -
          right.recommendation.monthlyCost ||
        left.catalogueIndex - right.catalogueIndex
    );

  return ranked.map(({ recommendation }) => recommendation);
}
