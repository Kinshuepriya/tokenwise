import {
  analyzeWorkload,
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
