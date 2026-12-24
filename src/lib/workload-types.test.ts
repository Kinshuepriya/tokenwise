
import { describe, it, expect } from "vitest";
import {
  validateWorkloadLine,
  validateWorkloadPortfolio,
  type WorkloadLine,
  type QualityRequirement,
  type TaskCategory,
} from "./workload-types";
import { IntakeExtractionSchema } from "./intake-schema";

const taskCategories: TaskCategory[] = [
  "chat",
  "classification_extraction",
  "summarisation",
  "code_generation",
  "rag_qa",
  "agentic_multi_step",
];

const qualityRequirements: QualityRequirement[] = [
  "frontier",
  "good_enough",
  "cheapest_that_works",
];

const validWorkload: WorkloadLine = {
  id: "workload-1",
  name: "Customer Support",
  modelId: "gpt-6.2-sol",
  taskCategory: "classification_extraction",
  qualityRequirement: "good_enough",
  complexity: "medium",
  monthlyRequests: 10000,
  averageInputTokens: 500,
  averageOutputTokens: 200,
  cachedInputPercentage: 30,
  batchEligiblePercentage: 50,
};

describe("validateWorkloadLine", () => {
  it("accepts a valid workload", () => {
    expect(() => validateWorkloadLine(validWorkload)).not.toThrow();
  });

  it.each(taskCategories)("accepts task category %s", (taskCategory) => {
    expect(() =>
      validateWorkloadLine({ ...validWorkload, taskCategory }),
    ).not.toThrow();
  });

  it.each(qualityRequirements)(
    "accepts quality requirement %s",
    (qualityRequirement) => {
      expect(() =>
        validateWorkloadLine({ ...validWorkload, qualityRequirement }),
      ).not.toThrow();
    },
  );

  it("rejects an empty workload ID", () => {
    expect(() =>
      validateWorkloadLine({ ...validWorkload, id: " " }),
    ).toThrow("Workload ID cannot be empty.");
  });

  it("rejects an empty workload name", () => {
    expect(() =>
      validateWorkloadLine({ ...validWorkload, name: "" }),
    ).toThrow("Workload name cannot be empty.");
  });

  it("rejects an unknown model ID", () => {
    expect(() =>
      validateWorkloadLine({
        ...validWorkload,
        modelId: "unknown-model",
      }),
    ).toThrow("Unknown model ID: unknown-model");
  });

  it("rejects negative monthly requests", () => {
    expect(() =>
      validateWorkloadLine({ ...validWorkload, monthlyRequests: -1 }),
    ).toThrow("Monthly requests must be a non-negative safe integer.");
  });

  it("rejects fractional token counts", () => {
    expect(() =>
      validateWorkloadLine({ ...validWorkload, averageInputTokens: 10.5 }),
    ).toThrow("Average input tokens must be a non-negative safe integer.");
  });

  it("rejects cached percentages above 100", () => {
    expect(() =>
      validateWorkloadLine({ ...validWorkload, cachedInputPercentage: 101 }),
    ).toThrow("Cached input percentage must be between 0 and 100.");
  });

  it("rejects negative batch percentages", () => {
    expect(() =>
      validateWorkloadLine({ ...validWorkload, batchEligiblePercentage: -1 }),
    ).toThrow("Batch eligible percentage must be between 0 and 100.");
  });
});

describe("IntakeExtractionSchema", () => {
  const intake = {
    name: "Customer support",
    taskCategory: "classification_extraction",
    complexity: "medium",
    monthlyRequests: 1000,
    averageInputTokens: 500,
    averageOutputTokens: 100,
  };

  it.each(taskCategories)("accepts task category %s", (taskCategory) => {
    expect(
      IntakeExtractionSchema.safeParse({ ...intake, taskCategory }).success,
    ).toBe(true);
  });

  it.each(qualityRequirements)(
    "accepts quality requirement %s when present",
    (qualityRequirement) => {
      expect(
        IntakeExtractionSchema.safeParse({
          ...intake,
          qualityRequirement,
        }).success,
      ).toBe(true);
    },
  );

  it("keeps quality preference optional for intake until its UI is added", () => {
    expect(IntakeExtractionSchema.safeParse(intake).success).toBe(true);
  });

  it("rejects an unsupported task category", () => {
    expect(
      IntakeExtractionSchema.safeParse({
        ...intake,
        taskCategory: "unsupported_task",
      }).success,
    ).toBe(false);
  });

  it("rejects an unsupported quality requirement", () => {
    expect(
      IntakeExtractionSchema.safeParse({
        ...intake,
        qualityRequirement: "unsupported_quality",
      }).success,
    ).toBe(false);
  });
});

describe("validateWorkloadPortfolio", () => {
  it("accepts a portfolio with valid workloads", () => {
    expect(() =>
      validateWorkloadPortfolio({ workloads: [validWorkload] }),
    ).not.toThrow();
  });

  it("rejects an empty portfolio", () => {
    expect(() =>
      validateWorkloadPortfolio({ workloads: [] }),
    ).toThrow("Portfolio must contain at least one workload.");
  });

  it("rejects duplicate workload IDs", () => {
    expect(() =>
      validateWorkloadPortfolio({
        workloads: [
          validWorkload,
          { ...validWorkload, name: "Another Workload" },
        ],
      }),
    ).toThrow("Duplicate workload ID: workload-1");
  });
});
