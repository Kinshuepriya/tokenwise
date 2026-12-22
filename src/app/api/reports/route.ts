import { z } from "zod";
import { optimizePortfolio } from "../../../lib/optimization-engine";
import { pricingCatalog } from "../../../lib/pricing-catalog";
import { prisma } from "../../../lib/prisma";
import type { Prisma } from "../../../generated/prisma/client";
import type { QualityRequirement, TaskCategory, TaskComplexity } from "../../../lib/workload-types";

export const runtime = "nodejs";

const taskCategories: readonly TaskCategory[] = [
  "chat",
  "classification_extraction",
  "summarisation",
  "code_generation",
  "rag_qa",
  "agentic_multi_step",
];

const qualityRequirements: readonly QualityRequirement[] = [
  "frontier",
  "good_enough",
  "cheapest_that_works",
];

const complexities: readonly TaskComplexity[] = ["low", "medium", "high"];
const validModelIds = new Set(pricingCatalog.map((model) => model.id));

const workloadSchema = z
  .object({
    id: z.string().refine((value) => value.trim().length > 0),
    name: z.string().refine((value) => value.trim().length > 0),
    modelId: z.string().refine((value) => validModelIds.has(value)),
    taskCategory: z.enum(taskCategories),
    qualityRequirement: z.enum(qualityRequirements),
    complexity: z.enum(complexities),
    monthlyRequests: z.number().safe().int().nonnegative(),
    averageInputTokens: z.number().safe().int().nonnegative(),
    averageOutputTokens: z.number().safe().int().nonnegative(),
    cachedInputPercentage: z.number().finite().min(0).max(100),
    batchEligiblePercentage: z.number().finite().min(0).max(100),
  })
  .strict();

const reportRequestSchema = z
  .object({
    workloads: z.array(workloadSchema).min(1).max(20),
    includeCommittedCapacityScenario: z.boolean().optional(),
  })
  .strict()
  .superRefine(({ workloads }, context) => {
    const workloadIds = new Set<string>();
    for (const [index, workload] of workloads.entries()) {
      if (workloadIds.has(workload.id)) {
        context.addIssue({
          code: "custom",
          path: ["workloads", index, "id"],
          message: "Workload IDs must be unique.",
        });
      }
      workloadIds.add(workload.id);
    }
  });

export async function POST(request: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { success: false, error: "Malformed JSON request body." },
      { status: 400 },
    );
  }

  const parsed = reportRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { success: false, error: "Invalid report request." },
      { status: 400 },
    );
  }

  const configuredAppUrl = process.env.APP_URL;
  let appOrigin: string;
  try {
    if (!configuredAppUrl) {
      throw new Error("APP_URL is not configured.");
    }
    const appUrl = new URL(configuredAppUrl);
    if (appUrl.protocol !== "http:" && appUrl.protocol !== "https:") {
      throw new Error("APP_URL must use HTTP or HTTPS.");
    }
    appOrigin = appUrl.origin;
  } catch {
    return Response.json(
      { success: false, error: "Unable to create report right now." },
      { status: 500 },
    );
  }

  const { workloads, includeCommittedCapacityScenario = false } = parsed.data;
  let optimizationResult: ReturnType<typeof optimizePortfolio>;
  try {
    optimizationResult = optimizePortfolio(
      { workloads },
      { includeCommittedCapacityScenario },
    );
  } catch {
    return Response.json(
      {
        success: false,
        error: "Workload values exceed supported calculation limits.",
      },
      { status: 400 },
    );
  }

  const createdAt = new Date();
  const expiresAt = new Date(
    createdAt.getTime() + 30 * 24 * 60 * 60 * 1000,
  );

  try {
    const report = await prisma.sharedReport.create({
      data: {
        createdAt,
        reportData: {
          version: 1,
          inputs: {
            workloads,
            options: { includeCommittedCapacityScenario },
          },
          result: JSON.parse(
            JSON.stringify(optimizationResult),
          ) as Prisma.InputJsonValue,
        },
        expiresAt,
      },
      select: {
        shareToken: true,
        expiresAt: true,
      },
    });

    const shareUrl = new URL(
      `/report/${report.shareToken}`,
      appOrigin,
    ).toString();

    return Response.json(
      {
        success: true,
        shareToken: report.shareToken,
        expiresAt: report.expiresAt,
        shareUrl,
      },
      { status: 201 },
    );
  } catch {
    return Response.json(
      { success: false, error: "Unable to create report right now." },
      { status: 500 },
    );
  }
}