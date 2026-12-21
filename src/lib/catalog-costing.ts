import {
  analyzeWorkload,
  calculateBatchCost,
  calculateCost,
  type CostResult,
  type Workload,
} from "./cost-engine";
import { getModelById } from "./pricing-catalog";

export type CatalogWorkload = Omit<Workload, "model"> & {
  modelId: string;
};

function requireModel(modelId: string) {
  const model = getModelById(modelId);
  if (!model) {
    throw new Error(`Unknown model ID: ${modelId}`);
  }
  return model;
}

export function calculateCatalogCost(
  modelId: string,
  inputTokens: number,
  outputTokens: number,
  cachedInputTokens?: number
): number {
  return calculateCost(
    inputTokens,
    outputTokens,
    requireModel(modelId),
    cachedInputTokens
  );
}

export function calculateCatalogCostWithBatch(
  modelId: string,
  inputTokens: number,
  outputTokens: number,
  cachedInputTokens = 0,
  batchEligiblePercentage = 0
): number {
  const model = requireModel(modelId);
  if (
    !Number.isFinite(batchEligiblePercentage) ||
    batchEligiblePercentage < 0 ||
    batchEligiblePercentage > 100
  ) {
    throw new Error("Batch-eligible percentage must be between 0 and 100.");
  }

  if (batchEligiblePercentage === 0) {
    return calculateCost(inputTokens, outputTokens, model, cachedInputTokens);
  }

  // Validate original counts before rounding could hide invalid token values.
  calculateCost(
    inputTokens,
    outputTokens,
    { ...model, inputPrice: 0, outputPrice: 0, cachedInputPrice: 0 },
    cachedInputTokens
  );

  const batchRatio = batchEligiblePercentage / 100;
  const batchInputTokens = Math.round(inputTokens * batchRatio);
  const batchOutputTokens = Math.round(outputTokens * batchRatio);
  const batchCachedInputTokens = Math.round(cachedInputTokens * batchRatio);

  return (
    calculateCost(
      inputTokens - batchInputTokens,
      outputTokens - batchOutputTokens,
      model,
      cachedInputTokens - batchCachedInputTokens
    ) +
    calculateBatchCost(
      batchInputTokens,
      batchOutputTokens,
      model,
      batchCachedInputTokens
    )
  );
}

export function analyzeCatalogWorkload(
  workload: CatalogWorkload,
  optimizedModelId: string
): CostResult {
  const { modelId, ...usage } = workload;
  const currentModel = requireModel(modelId);
  const optimizedModel = requireModel(optimizedModelId);
  if ((workload.monthlyCachedInputTokens ?? 0) > 0) {
    const unsupportedModels = [
      currentModel.cachedInputPrice === undefined
        ? `Current model "${currentModel.name}"`
        : null,
      optimizedModel.cachedInputPrice === undefined
        ? `Optimized model "${optimizedModel.name}"`
        : null,
    ].filter((model): model is string => model !== null);
    if (unsupportedModels.length > 0) {
      const supportVerb = unsupportedModels.length === 1 ? "does not" : "do not";
      throw new Error(
        `${unsupportedModels.join(" and ")} ${supportVerb} support cached-input pricing.`
      );
    }
  }

  return analyzeWorkload(
    {
      ...usage,
      model: currentModel,
    },
    optimizedModel
  );
}
