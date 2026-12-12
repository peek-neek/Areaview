-- CreateTable
CREATE TABLE "LookupCache" (
    "key" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LookupCache_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE INDEX "LookupCache_expiresAt_idx" ON "LookupCache"("expiresAt");
