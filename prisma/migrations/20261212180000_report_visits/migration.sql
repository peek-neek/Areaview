-- Buyer tools: "I've toured this", a 1-5 star rating, and when the owner
-- last opened the analysis (the dashboard's "Recently opened").
ALTER TABLE "Report" ADD COLUMN "touredAt" TIMESTAMP(3),
ADD COLUMN "rating" INTEGER,
ADD COLUMN "lastOpenedAt" TIMESTAMP(3);

CREATE INDEX "Report_userId_lastOpenedAt_idx" ON "Report"("userId", "lastOpenedAt" DESC);
