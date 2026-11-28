-- AlterTable
ALTER TABLE "Report" ADD COLUMN "buildSeconds" INTEGER;

-- Existing reports whose steps have all finished: the time to the last one,
-- when that's plausibly the first build (under an hour; a later rerun would
-- otherwise count). The rest stay null and show no build time.
UPDATE "Report" r
SET "buildSeconds" = b.secs
FROM (
  SELECT j."reportId",
         CEIL(EXTRACT(EPOCH FROM (MAX(j."finishedAt") - r2."createdAt")))::int AS secs
  FROM "ReportJob" j
  JOIN "Report" r2 ON r2.id = j."reportId"
  GROUP BY j."reportId", r2."createdAt"
  HAVING BOOL_AND(j.status IN ('completed', 'failed') AND j."finishedAt" IS NOT NULL)
) b
WHERE r.id = b."reportId" AND b.secs BETWEEN 0 AND 3600;
