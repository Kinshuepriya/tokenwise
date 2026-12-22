CREATE TABLE "LeadRateLimit" (
    "bucketKey" CHAR(64) NOT NULL,
    "windowStartedAt" TIMESTAMPTZ(3) NOT NULL,
    "requestCount" INTEGER NOT NULL,

    CONSTRAINT "LeadRateLimit_pkey" PRIMARY KEY ("bucketKey")
);

CREATE INDEX "LeadRateLimit_windowStartedAt_idx"
    ON "LeadRateLimit"("windowStartedAt");