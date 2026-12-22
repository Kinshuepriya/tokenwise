
import { getModelById } from "./pricing-catalog";

export type TaskCategory =
  | "chat"
  | "classification_extraction"
  | "summarisation"
  | "code_generation"
  | "rag_qa"
  | "agentic_multi_step";

export type QualityRequirement =
  | "frontier"
  | "good_enough"
  | "cheapest_that_works";

export type TaskComplexity =
  | "low"
  | "medium"
  | "high";

export interface WorkloadLine {
  id: string;
  name: string;
  modelId: string;

  taskCategory: TaskCategory;
  qualityRequirement: QualityRequirement;
  complexity: TaskComplexity;

  monthlyRequests: number;
  averageInputTokens: number;
  averageOutputTokens: number;

  cachedInputPercentage: number;
  batchEligiblePercentage: number;
}

export interface WorkloadPortfolio {
  workloads: WorkloadLine[];
}

const TASK_CATEGORIES: TaskCategory[] = [
  "chat",
  "classification_extraction",
  "summarisation",
  "code_generation",
  "rag_qa",
  "agentic_multi_step",
];

const QUALITY_REQUIREMENTS: QualityRequirement[] = [
  "frontier",
  "good_enough",
  "cheapest_that_works",
];

const TASK_COMPLEXITIES: TaskComplexity[] = [
  "low",
  "medium",
  "high",
];

function isNonNegativeSafeInteger(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 0;
}

function isValidPercentage(value: number): boolean {
  return Number.isFinite(value) && value >= 0 && value <= 100;
}

export function validateWorkloadLine(line: WorkloadLine): void {
  if (!line.id.trim()) {
    throw new Error("Workload ID cannot be empty.");
  }

  if (!line.name.trim()) {
    throw new Error("Workload name cannot be empty.");
  }

  if (!getModelById(line.modelId)) {
    throw new Error(`Unknown model ID: ${line.modelId}`);
  }

  if (!TASK_CATEGORIES.includes(line.taskCategory)) {
    throw new Error("Invalid task category.");
  }

  if (!QUALITY_REQUIREMENTS.includes(line.qualityRequirement)) {
    throw new Error("Invalid quality requirement.");
  }

  if (!TASK_COMPLEXITIES.includes(line.complexity)) {
    throw new Error("Invalid task complexity.");
  }

  if (!isNonNegativeSafeInteger(line.monthlyRequests)) {
    throw new Error("Monthly requests must be a non-negative safe integer.");
  }

  if (!isNonNegativeSafeInteger(line.averageInputTokens)) {
    throw new Error("Average input tokens must be a non-negative safe integer.");
  }

  if (!isNonNegativeSafeInteger(line.averageOutputTokens)) {
    throw new Error("Average output tokens must be a non-negative safe integer.");
  }

  if (!isValidPercentage(line.cachedInputPercentage)) {
    throw new Error("Cached input percentage must be between 0 and 100.");
  }

  if (!isValidPercentage(line.batchEligiblePercentage)) {
    throw new Error("Batch eligible percentage must be between 0 and 100.");
  }
}

export function validateWorkloadPortfolio(
  portfolio: WorkloadPortfolio,
): void {
  if (!Array.isArray(portfolio.workloads) || portfolio.workloads.length === 0) {
    throw new Error("Portfolio must contain at least one workload.");
  }

  const ids = new Set<string>();

  for (const workload of portfolio.workloads) {
    validateWorkloadLine(workload);

    if (ids.has(workload.id)) {
      throw new Error(`Duplicate workload ID: ${workload.id}`);
    }

    ids.add(workload.id);
  }
}
