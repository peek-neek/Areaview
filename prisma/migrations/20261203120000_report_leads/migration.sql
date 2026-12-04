-- CreateTable
CREATE TABLE "ReportLead" (
    "id" TEXT NOT NULL,
    "reportId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "emailVerifiedAt" TIMESTAMP(3),
    "phoneVerifiedAt" TIMESTAMP(3),
    "consentText" TEXT NOT NULL,
    "consentAt" TIMESTAMP(3) NOT NULL,
    "downloadToken" TEXT,
    "verifiedAt" TIMESTAMP(3),
    "ip" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReportLead_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LeadVerification" (
    "id" TEXT NOT NULL,
    "leadId" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "target" TEXT NOT NULL,
    "codeHash" TEXT,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "ip" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "verifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LeadVerification_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ReportLead_downloadToken_key" ON "ReportLead"("downloadToken");

-- CreateIndex
CREATE INDEX "ReportLead_reportId_createdAt_idx" ON "ReportLead"("reportId", "createdAt" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "ReportLead_reportId_email_key" ON "ReportLead"("reportId", "email");

-- CreateIndex
CREATE INDEX "LeadVerification_target_createdAt_idx" ON "LeadVerification"("target", "createdAt");

-- CreateIndex
CREATE INDEX "LeadVerification_ip_createdAt_idx" ON "LeadVerification"("ip", "createdAt");

-- CreateIndex
CREATE INDEX "LeadVerification_leadId_createdAt_idx" ON "LeadVerification"("leadId", "createdAt");

-- AddForeignKey
ALTER TABLE "ReportLead" ADD CONSTRAINT "ReportLead_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "Report"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LeadVerification" ADD CONSTRAINT "LeadVerification_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "ReportLead"("id") ON DELETE CASCADE ON UPDATE CASCADE;

