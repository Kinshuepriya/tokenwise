-- CreateTable
CREATE TABLE "IntakeDailyBudget" (
    "dayKey" VARCHAR(10) NOT NULL,
    "reservedMicroDollars" BIGINT NOT NULL DEFAULT 0,
    "requestCount" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "IntakeDailyBudget_pkey" PRIMARY KEY ("dayKey")
);
