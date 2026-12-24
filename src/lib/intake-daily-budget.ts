import "server-only";

import { prisma } from "./prisma";

const DAILY_BUDGET_MICRO_DOLLARS = BigInt(5_000_000);

// Conservative fixed reservation per Gemini request: $0.005.
const REQUEST_RESERVATION_MICRO_DOLLARS = BigInt(5_000);

export async function reserveIntakeBudget(): Promise<boolean> {
  const rows = await prisma.$queryRaw<Array<{ dayKey: string }>>`
    INSERT INTO "IntakeDailyBudget"
      ("dayKey", "reservedMicroDollars", "requestCount", "updatedAt")
    VALUES (
      to_char(CURRENT_TIMESTAMP AT TIME ZONE 'UTC', 'YYYY-MM-DD'),
      ${REQUEST_RESERVATION_MICRO_DOLLARS},
      1,
      CURRENT_TIMESTAMP
    )
    ON CONFLICT ("dayKey") DO UPDATE SET
      "reservedMicroDollars" =
        "IntakeDailyBudget"."reservedMicroDollars"
        + EXCLUDED."reservedMicroDollars",
      "requestCount" = "IntakeDailyBudget"."requestCount" + 1,
      "updatedAt" = CURRENT_TIMESTAMP
    WHERE "IntakeDailyBudget"."reservedMicroDollars"
      + EXCLUDED."reservedMicroDollars"
      <= ${DAILY_BUDGET_MICRO_DOLLARS}
    RETURNING "dayKey"
  `;

  return rows.length === 1;
}
