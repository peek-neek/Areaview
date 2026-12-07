-- CreateTable
CREATE TABLE "ChatWindow" (
    "userId" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ChatWindow_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "RewriteUsage" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "reportId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RewriteUsage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "RewriteUsage_reportId_idx" ON "RewriteUsage"("reportId");
