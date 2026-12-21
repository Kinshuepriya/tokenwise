import type { CatalogWorkload } from "./catalog-costing";
import { calculateCatalogCost } from "./catalog-costing";
import { getModelById, pricingCatalog } from "./pricing-catalog";

export interface ModelRecommendation {
  modelId: string;
  modelName: string;
  provider: string;
  monthlyCost: number;
  monthlySavings: number;
  savingsPercentage: number;
  isCurrentModel: boolean;
}

export function recommendModels(
  workload: CatalogWorkload
): ModelRecommendation[] {
  const currentModel = getModelById(workload.modelId);
  if (!currentModel) {
    throw new Error(`Unknown model ID: ${workload.modelId}`);
  }

  const cachedInputTokens = workload.monthlyCachedInputTokens ?? 0;
  const currentCost = calculateCatalogCost(
    workload.modelId,
    workload.monthlyInputTokens,
    workload.monthlyOutputTokens,
    cachedInputTokens
  );

  const ranked = pricingCatalog
    .map((model, catalogueIndex) => {
      if (cachedInputTokens > 0 && model.cachedInputPrice === undefined) {
        return null;
      }

      const monthlyCost = calculateCatalogCost(
        model.id,
        workload.monthlyInputTokens,
        workload.monthlyOutputTokens,
        cachedInputTokens
      );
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
            currentCost === 0 ? 0 : (monthlySavings / currentCost) * 100,
          isCurrentModel: model.id === workload.modelId,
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
        left.recommendation.monthlyCost - right.recommendation.monthlyCost ||
        left.catalogueIndex - right.catalogueIndex
    );

  return ranked.map(({ recommendation }) => recommendation);
}
