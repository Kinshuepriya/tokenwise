-- CreateTable
CREATE TABLE "Lead" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT,
    "consentedAt" TIMESTAMPTZ(3) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Lead_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SharedReport" (
    "id" TEXT NOT NULL,
    "shareToken" UUID NOT NULL,
    "reportData" JSONB NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMPTZ(3),
    "leadId" TEXT,

    CONSTRAINT "SharedReport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Lead_email_key" ON "Lead"("email");

-- CreateIndex
CREATE INDEX "Lead_createdAt_idx" ON "Lead"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "SharedReport_shareToken_key" ON "SharedReport"("shareToken");

-- CreateIndex
CREATE INDEX "SharedReport_leadId_createdAt_idx" ON "SharedReport"("leadId", "createdAt");

-- CreateIndex
CREATE INDEX "SharedReport_expiresAt_idx" ON "SharedReport"("expiresAt");

-- CreateIndex
CREATE INDEX "SharedReport_createdAt_idx" ON "SharedReport"("createdAt");

-- AddForeignKey
ALTER TABLE "SharedReport" ADD CONSTRAINT "SharedReport_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "Lead"("id") ON DELETE SET NULL ON UPDATE CASCADE;
