import "server-only";

import { z } from "zod";
import { prisma } from "./prisma";

const uuidTokenPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const savingsSchema = z.object({
  modelDowngrade: z.number().finite(),
  caching: z.number().finite(),
  batch: z.number().finite(),
  committedCapacity: z.number().finite(),
  total: z.number().finite(),
});

const workloadResultSchema = z.object({
  workloadName: z.string(),
  originalModelName: z.string(),
  recommendedModelName: z.string(),
  baselineMonthlyCost: z.number().finite(),
  optimizedMonthlyCost: z.number().finite(),
  monthlySavings: z.number().finite(),
  savingsPercentage: z.number().finite(),
  reasoning: z.string(),
});

const optimizationResultSchema = z.object({
  baselineMonthlyCost: z.number().finite(),
  optimizedMonthlyCost: z.number().finite(),
  monthlySavings: z.number().finite(),
  annualSavings: z.number().finite(),
  savingsPercentage: z.number().finite(),
  savings: savingsSchema,
  workloads: z.array(workloadResultSchema),
});

const reportDataSchema = z.object({
  version: z.literal(1),
  result: optimizationResultSchema,
});

export type PublicOptimizationReport = z.infer<typeof optimizationResultSchema>;

export function isValidShareToken(shareToken: string): boolean {
  return uuidTokenPattern.test(shareToken);
}

export async function getPublicSharedReport(
  shareToken: string,
): Promise<PublicOptimizationReport | null> {
  if (!isValidShareToken(shareToken)) {
    return null;
  }

  const sharedReport = await prisma.sharedReport.findUnique({
    where: { shareToken },
    select: {
      reportData: true,
      expiresAt: true,
    },
  });

  if (
    !sharedReport ||
    (sharedReport.expiresAt !== null &&
      sharedReport.expiresAt.getTime() <= Date.now())
  ) {
    return null;
  }

  return reportDataSchema.parse(sharedReport.reportData).result;
}
