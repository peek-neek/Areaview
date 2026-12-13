-- Comparisons of up to five properties: the A / B columns become a list of
-- reports with their column position (0 = A, 1 = B…). Existing comparisons
-- keep their order.
CREATE TABLE "ComparisonReport" (
    "comparisonId" TEXT NOT NULL,
    "reportId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "ComparisonReport_pkey" PRIMARY KEY ("comparisonId","reportId")
);

CREATE INDEX "ComparisonReport_reportId_idx" ON "ComparisonReport"("reportId");

ALTER TABLE "ComparisonReport" ADD CONSTRAINT "ComparisonReport_comparisonId_fkey" FOREIGN KEY ("comparisonId") REFERENCES "Comparison"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ComparisonReport" ADD CONSTRAINT "ComparisonReport_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "Report"("id") ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "ComparisonReport" ("comparisonId", "reportId", "position")
SELECT "id", "reportAId", 0 FROM "Comparison";
INSERT INTO "ComparisonReport" ("comparisonId", "reportId", "position")
SELECT "id", "reportBId", 1 FROM "Comparison"
ON CONFLICT DO NOTHING;

ALTER TABLE "Comparison" DROP CONSTRAINT "Comparison_reportAId_fkey";
ALTER TABLE "Comparison" DROP CONSTRAINT "Comparison_reportBId_fkey";
DROP INDEX "Comparison_reportAId_idx";
DROP INDEX "Comparison_reportBId_idx";
ALTER TABLE "Comparison" DROP COLUMN "reportAId",
DROP COLUMN "reportBId";
