-- AlterTable
ALTER TABLE "ReportShare" ADD COLUMN "tabs" TEXT[] DEFAULT ARRAY['overview', 'amenities', 'commute', 'schools', 'safety', 'neighbourhood', 'upside', 'calculators']::TEXT[];
