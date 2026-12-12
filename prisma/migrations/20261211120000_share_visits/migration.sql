-- CreateTable
CREATE TABLE "ShareVisit" (
    "id" TEXT NOT NULL,
    "reportId" TEXT NOT NULL,
    "visitorId" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "device" TEXT NOT NULL,
    "tabs" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "seconds" INTEGER NOT NULL DEFAULT 0,
    "listingClicks" INTEGER NOT NULL DEFAULT 0,
    "contactClicks" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ShareVisit_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ShareVisit_reportId_createdAt_idx" ON "ShareVisit"("reportId", "createdAt");

-- CreateIndex
CREATE INDEX "ShareVisit_reportId_visitorId_lastSeenAt_idx" ON "ShareVisit"("reportId", "visitorId", "lastSeenAt");

-- AddForeignKey
ALTER TABLE "ShareVisit" ADD CONSTRAINT "ShareVisit_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "Report"("id") ON DELETE CASCADE ON UPDATE CASCADE;
