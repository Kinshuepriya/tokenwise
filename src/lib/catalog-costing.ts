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
  return analyzeWorkload(
    {
      ...usage,
      model: requireModel(modelId),
    },
    requireModel(optimizedModelId)
  );
}
