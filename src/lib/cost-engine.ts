
export interface ModelPricing {
  name: string;
  inputPrice: number;
  outputPrice: number;
}

export interface Workload {
  model: ModelPricing;
  monthlyInputTokens: number;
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

function validatePricing(pricing: ModelPricing): void {
  if (
    !pricing.name.trim() ||
    !Number.isFinite(pricing.inputPrice) ||
    !Number.isFinite(pricing.outputPrice) ||
    pricing.inputPrice < 0 ||
    pricing.outputPrice < 0
  ) {
    throw new Error("Invalid model pricing.");
  }
}

export function calculateCost(
  inputTokens: number,
  outputTokens: number,
  pricing: ModelPricing
): number {
  validateTokens(inputTokens);
  validateTokens(outputTokens);
  validatePricing(pricing);

  const inputCost = (inputTokens / 1_000_000) * pricing.inputPrice;
  const outputCost = (outputTokens / 1_000_000) * pricing.outputPrice;

  const total = inputCost + outputCost;

  if (!Number.isFinite(total)) {
    throw new Error("Calculated cost is not finite.");
  }

  return total;
}

export function analyzeWorkload(
  workload: Workload,
  optimizedModel: ModelPricing
): CostResult {
  const currentCost = calculateCost(
    workload.monthlyInputTokens,
    workload.monthlyOutputTokens,
    workload.model
  );

  const optimizedCost = calculateCost(
    workload.monthlyInputTokens,
    workload.monthlyOutputTokens,
    optimizedModel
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
