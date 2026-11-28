-- CreateEnum
CREATE TYPE "ShareAccess" AS ENUM ('anyone', 'restricted');

-- CreateTable
CREATE TABLE "ReportShare" (
    "token" TEXT NOT NULL,
    "reportId" TEXT NOT NULL,
    "access" "ShareAccess" NOT NULL DEFAULT 'anyone',
    "emails" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReportShare_pkey" PRIMARY KEY ("token")
);

-- CreateIndex
CREATE UNIQUE INDEX "ReportShare_reportId_key" ON "ReportShare"("reportId");

-- AddForeignKey
ALTER TABLE "ReportShare" ADD CONSTRAINT "ReportShare_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "Report"("id") ON DELETE CASCADE ON UPDATE CASCADE;
