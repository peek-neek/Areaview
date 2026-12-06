-- CreateEnum
CREATE TYPE "LeadStatus" AS ENUM ('new', 'interested', 'contacted');

-- AlterTable
ALTER TABLE "ReportLead" ADD COLUMN     "status" "LeadStatus" NOT NULL DEFAULT 'new';
