export interface CostPricing {
  name: string;
  inputPrice: number;
  outputPrice: number;
  cachedInputPrice?: number;
  batchInputPrice?: number;
  batchOutputPrice?: number;
  batchCachedInputPrice?: number;
}

export interface Workload {
  model: CostPricing;
  monthlyInputTokens: number;
  monthlyCachedInputTokens?: number;
  monthlyOutputTokens: number;
}

export interface CostResult {
  currentCost: number;
  optimizedCost: number;
  monthlySavings: number;
  savingsPercentage: number;
}

function validateTokens(tokens: number): void {
  if (!Number.isSafeInteger(tokens) || tokens < 0) {
    throw new Error("Token counts must be non-negative safe integers.");
  }
}

function validatePricing(pricing: CostPricing): void {
  if (
    !pricing.name.trim() ||
    !Number.isFinite(pricing.inputPrice) ||
    !Number.isFinite(pricing.outputPrice) ||
    pricing.inputPrice < 0 ||
    pricing.outputPrice < 0 ||
    (pricing.cachedInputPrice !== undefined &&
      (!Number.isFinite(pricing.cachedInputPrice) ||
        pricing.cachedInputPrice < 0)) ||
    (pricing.batchInputPrice !== undefined &&
      (!Number.isFinite(pricing.batchInputPrice) ||
        pricing.batchInputPrice < 0)) ||
    (pricing.batchOutputPrice !== undefined &&
      (!Number.isFinite(pricing.batchOutputPrice) ||
        pricing.batchOutputPrice < 0)) ||
    (pricing.batchCachedInputPrice !== undefined &&
      (!Number.isFinite(pricing.batchCachedInputPrice) ||
        pricing.batchCachedInputPrice < 0))
  ) {
    throw new Error("Invalid model pricing.");
  }
}

export function calculateCost(
  inputTokens: number,
  outputTokens: number,
  pricing: CostPricing,
  cachedInputTokens = 0
): number {
  validateTokens(inputTokens);
  validateTokens(outputTokens);
  validateTokens(cachedInputTokens);
  if (cachedInputTokens > inputTokens) {
    throw new Error("Cached input tokens cannot exceed total input tokens.");
  }
  validatePricing(pricing);

  if (cachedInputTokens > 0 && pricing.cachedInputPrice === undefined) {
    throw new Error("Cached input tokens require a cached input price.");
  }

  const regularInputTokens = inputTokens - cachedInputTokens;
  const inputCost = (regularInputTokens / 1_000_000) * pricing.inputPrice;
  const cachedInputCost =
    (cachedInputTokens / 1_000_000) * (pricing.cachedInputPrice ?? 0);
  const outputCost = (outputTokens / 1_000_000) * pricing.outputPrice;

  const total = inputCost + cachedInputCost + outputCost;

  if (!Number.isFinite(total)) {
    throw new Error("Calculated cost is not finite.");
  }

  return total;
}

export function calculateBatchCost(
  inputTokens: number,
  outputTokens: number,
  pricing: CostPricing,
  cachedInputTokens = 0
): number {
  validateTokens(inputTokens);
  validateTokens(outputTokens);
  validateTokens(cachedInputTokens);
  if (cachedInputTokens > inputTokens) {
    throw new Error("Cached input tokens cannot exceed total input tokens.");
  }
  validatePricing(pricing);

  if (pricing.batchInputPrice === undefined || pricing.batchOutputPrice === undefined) {
    throw new Error("Batch pricing requires batch input and output prices.");
  }
  if (cachedInputTokens > 0 && pricing.batchCachedInputPrice === undefined) {
    throw new Error("Cached input tokens require batch cached input pricing.");
  }

  const regularInputTokens = inputTokens - cachedInputTokens;
  const inputCost =
    (regularInputTokens / 1_000_000) * pricing.batchInputPrice;
  const cachedInputCost =
    (cachedInputTokens / 1_000_000) * (pricing.batchCachedInputPrice ?? 0);
  const outputCost =
    (outputTokens / 1_000_000) * pricing.batchOutputPrice;
  const total = inputCost + cachedInputCost + outputCost;

  if (!Number.isFinite(total)) {
    throw new Error("Calculated cost is not finite.");
  }

  return total;
}

export function analyzeWorkload(
  workload: Workload,
  optimizedModel: CostPricing
): CostResult {
  const currentCost = calculateCost(
    workload.monthlyInputTokens,
    workload.monthlyOutputTokens,
    workload.model,
    workload.monthlyCachedInputTokens
  );

  const optimizedCost = calculateCost(
    workload.monthlyInputTokens,
    workload.monthlyOutputTokens,
    optimizedModel,
    workload.monthlyCachedInputTokens
  );

  const monthlySavings = currentCost - optimizedCost;

  const savingsPercentage =
    currentCost > 0
      ? (monthlySavings / currentCost) * 100
      : 0;

  return {
    currentCost,
    optimizedCost,
    monthlySavings,
    savingsPercentage,
  };
}
