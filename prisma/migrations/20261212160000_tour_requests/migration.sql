-- "Request a tour" on Pro share links: what the visitor asked, on their lead.
ALTER TABLE "ReportLead" ADD COLUMN "tourRequestedAt" TIMESTAMP(3),
ADD COLUMN "tourTimes" TEXT,
ADD COLUMN "tourMessage" TEXT;

-- Whether a code was sent for a tour request.
ALTER TABLE "LeadVerification" ADD COLUMN "forTour" BOOLEAN NOT NULL DEFAULT false;
