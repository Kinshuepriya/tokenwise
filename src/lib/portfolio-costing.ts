import { calculateCost, calculateBatchCost } from "./cost-engine";
import { getModelById } from "./pricing-catalog";
import {
  validateWorkloadPortfolio,
  type WorkloadPortfolio,
} from "./workload-types";

export interface PortfolioLineResult {
  workloadId: string;
  workloadName: string;
  modelId: string;
  modelName: string;
  monthlyInputTokens: number;
  monthlyCachedInputTokens: number;
  monthlyOutputTokens: number;
  monthlyCost: number;
  annualCost: number;
}

export interface PortfolioCostResult {
  lines: PortfolioLineResult[];
  totalMonthlyCost: number;
  totalAnnualCost: number;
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

function calculateLineCost(
  workload: WorkloadPortfolio["workloads"][number],
): PortfolioLineResult {
  const model = getModelById(workload.modelId);

  if (!model) {
    throw new Error(`Unknown model ID: ${workload.modelId}`);
  }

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

  let monthlyCost: number;

  if (workload.batchEligiblePercentage === 0) {
    monthlyCost = calculateCost(
      monthlyInputTokens,
      monthlyOutputTokens,
      model,
      monthlyCachedInputTokens,
    );
  } else {
    if (
      model.batchInputPrice === undefined ||
      model.batchOutputPrice === undefined
    ) {
      throw new Error(
        `Model "${model.name}" does not support batch pricing.`,
      );
    }

    // Estimate the eligible share proportionally.
    const batchInputTokens = Math.round(
      monthlyInputTokens * (workload.batchEligiblePercentage / 100),
    );

    const batchOutputTokens = Math.round(
      monthlyOutputTokens * (workload.batchEligiblePercentage / 100),
    );

    // Split cached tokens proportionally across standard and batch usage.
    const batchCachedInputTokens = Math.round(
      batchInputTokens * (workload.cachedInputPercentage / 100),
    );

    const standardInputTokens = monthlyInputTokens - batchInputTokens;
    const standardOutputTokens = monthlyOutputTokens - batchOutputTokens;
    const standardCachedInputTokens =
      monthlyCachedInputTokens - batchCachedInputTokens;

    const standardCost = calculateCost(
      standardInputTokens,
      standardOutputTokens,
      model,
      standardCachedInputTokens,
    );

    const batchCost = calculateBatchCost(
      batchInputTokens,
      batchOutputTokens,
      model,
      batchCachedInputTokens,
    );

    monthlyCost = standardCost + batchCost;
  }

  const annualCost = monthlyCost * 12;

  if (!Number.isFinite(monthlyCost) || !Number.isFinite(annualCost)) {
    throw new Error(`Cost for "${workload.name}" is not finite.`);
  }

  return {
    workloadId: workload.id,
    workloadName: workload.name,
    modelId: model.id,
    modelName: model.name,
    monthlyInputTokens,
    monthlyCachedInputTokens,
    monthlyOutputTokens,
    monthlyCost,
    annualCost,
  };
}

export function calculatePortfolioCost(
  portfolio: WorkloadPortfolio,
): PortfolioCostResult {
  validateWorkloadPortfolio(portfolio);

  const lines = portfolio.workloads.map(calculateLineCost);

  const totalMonthlyCost = lines.reduce(
    (total, line) => total + line.monthlyCost,
    0,
  );

  const totalAnnualCost = totalMonthlyCost * 12;

  if (!Number.isFinite(totalMonthlyCost) || !Number.isFinite(totalAnnualCost)) {
    throw new Error("Portfolio cost calculation produced a non-finite result.");
  }

  return {
    lines,
    totalMonthlyCost,
    totalAnnualCost,
  };
}
