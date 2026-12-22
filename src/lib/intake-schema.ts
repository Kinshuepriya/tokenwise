import { z } from "zod";

export const IntakeExtractionSchema = z
  .object({
    name: z.string().trim().min(1).max(100).nullable(),

    taskCategory: z
      .enum([
        "chat",
        "classification_extraction",
        "summarisation",
        "code_generation",
        "rag_qa",
        "agentic_multi_step",
      ])
      .nullable(),

    qualityRequirement: z
      .enum(["frontier", "good_enough", "cheapest_that_works"])
      .nullable()
      .optional(),

    complexity: z.enum(["low", "medium", "high"]).nullable(),

    monthlyRequests: z
      .number()
      .int()
      .min(0)
      .max(Number.MAX_SAFE_INTEGER)
      .nullable(),

    averageInputTokens: z
      .number()
      .int()
      .min(0)
      .max(Number.MAX_SAFE_INTEGER)
      .nullable(),

    averageOutputTokens: z
      .number()
      .int()
      .min(0)
      .max(Number.MAX_SAFE_INTEGER)
      .nullable(),
  })
  .strict();

export type IntakeExtraction = z.infer<
  typeof IntakeExtractionSchema
>;
