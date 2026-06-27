-- CreateEnum
CREATE TYPE "BlockStatus" AS ENUM ('ACTIVE', 'COMPLETED', 'PARTIAL', 'FAILED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "CompletionResult" AS ENUM ('YES', 'PARTIAL', 'NO');

-- CreateEnum
CREATE TYPE "DistractionCategory" AS ENUM ('DATING', 'YOUTUBE_IDEA', 'AI_IDEA', 'WORRY', 'SOCIAL_MEDIA', 'FOOTBALL', 'OTHER');

-- CreateEnum
CREATE TYPE "AthleteSessionType" AS ENUM ('FOOTBALL_MATCH', 'FOOTBALL_DRILLS', 'STRENGTH', 'RUN', 'MOBILITY');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "timezone" TEXT NOT NULL DEFAULT 'UTC',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HarnessMode" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "purpose" TEXT NOT NULL,
    "identityLine" TEXT NOT NULL,
    "activationPhrase" TEXT NOT NULL,
    "rules" JSONB NOT NULL DEFAULT '[]',
    "color" TEXT NOT NULL DEFAULT '#6A98F0',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HarnessMode_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HarnessBlock" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "modeId" TEXT,
    "target" TEXT NOT NULL,
    "winCondition" TEXT NOT NULL,
    "nextAction" TEXT,
    "durationMinutes" INTEGER NOT NULL DEFAULT 60,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMP(3),
    "status" "BlockStatus" NOT NULL DEFAULT 'ACTIVE',
    "completionResult" "CompletionResult",
    "visibleOutput" TEXT,
    "focusScore" INTEGER,
    "energyScore" INTEGER,
    "topDistraction" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HarnessBlock_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ParkedDistraction" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "blockId" TEXT,
    "category" "DistractionCategory" NOT NULL DEFAULT 'OTHER',
    "thought" TEXT NOT NULL,
    "parkUntil" TIMESTAMP(3),
    "returnAction" TEXT,
    "resolved" BOOLEAN NOT NULL DEFAULT false,
    "resolvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ParkedDistraction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AthleteSession" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "sessionType" "AthleteSessionType" NOT NULL,
    "target" TEXT,
    "durationMinutes" INTEGER,
    "completed" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AthleteSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AthleteMetric" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "metricName" TEXT NOT NULL,
    "metricValue" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AthleteMetric_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DailyReview" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "harnessBlocksCompleted" INTEGER NOT NULL DEFAULT 0,
    "athleteWorkDone" BOOLEAN NOT NULL DEFAULT false,
    "mainOutput" TEXT,
    "biggestDistraction" TEXT,
    "tomorrowFirstTarget" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DailyReview_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WeeklyReview" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "weekStartDate" DATE NOT NULL,
    "workBlocks" INTEGER NOT NULL DEFAULT 0,
    "athleteBlocks" INTEGER NOT NULL DEFAULT 0,
    "footballSessions" INTEGER NOT NULL DEFAULT 0,
    "strengthSessions" INTEGER NOT NULL DEFAULT 0,
    "biggestDistraction" TEXT,
    "bestOutput" TEXT,
    "neverMissTwice" BOOLEAN NOT NULL DEFAULT false,
    "harnessScore" INTEGER NOT NULL DEFAULT 0,
    "nextWeekMainMission" TEXT,
    "whatWorked" TEXT,
    "whatToReduce" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WeeklyReview_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserSettings" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "officeDays" INTEGER[] DEFAULT ARRAY[1, 2, 3, 4, 5]::INTEGER[],
    "officeStartTime" TEXT NOT NULL DEFAULT '12:00',
    "officeEndTime" TEXT NOT NULL DEFAULT '20:00',
    "weekdayMinimumBlocks" INTEGER NOT NULL DEFAULT 1,
    "weekendMinimumBlocks" INTEGER NOT NULL DEFAULT 3,
    "footballTargetPerWeek" INTEGER NOT NULL DEFAULT 2,
    "strengthTargetPerWeek" INTEGER NOT NULL DEFAULT 2,
    "runningTargetPerWeek" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserSettings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "HarnessMode_userId_idx" ON "HarnessMode"("userId");

-- CreateIndex
CREATE INDEX "HarnessBlock_userId_startedAt_idx" ON "HarnessBlock"("userId", "startedAt");

-- CreateIndex
CREATE INDEX "HarnessBlock_userId_status_idx" ON "HarnessBlock"("userId", "status");

-- CreateIndex
CREATE INDEX "ParkedDistraction_userId_resolved_idx" ON "ParkedDistraction"("userId", "resolved");

-- CreateIndex
CREATE INDEX "AthleteSession_userId_createdAt_idx" ON "AthleteSession"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "AthleteMetric_sessionId_idx" ON "AthleteMetric"("sessionId");

-- CreateIndex
CREATE INDEX "DailyReview_userId_idx" ON "DailyReview"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "DailyReview_userId_date_key" ON "DailyReview"("userId", "date");

-- CreateIndex
CREATE INDEX "WeeklyReview_userId_idx" ON "WeeklyReview"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "WeeklyReview_userId_weekStartDate_key" ON "WeeklyReview"("userId", "weekStartDate");

-- CreateIndex
CREATE UNIQUE INDEX "UserSettings_userId_key" ON "UserSettings"("userId");

-- AddForeignKey
ALTER TABLE "HarnessMode" ADD CONSTRAINT "HarnessMode_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HarnessBlock" ADD CONSTRAINT "HarnessBlock_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HarnessBlock" ADD CONSTRAINT "HarnessBlock_modeId_fkey" FOREIGN KEY ("modeId") REFERENCES "HarnessMode"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ParkedDistraction" ADD CONSTRAINT "ParkedDistraction_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ParkedDistraction" ADD CONSTRAINT "ParkedDistraction_blockId_fkey" FOREIGN KEY ("blockId") REFERENCES "HarnessBlock"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AthleteSession" ADD CONSTRAINT "AthleteSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AthleteMetric" ADD CONSTRAINT "AthleteMetric_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AthleteMetric" ADD CONSTRAINT "AthleteMetric_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "AthleteSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DailyReview" ADD CONSTRAINT "DailyReview_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WeeklyReview" ADD CONSTRAINT "WeeklyReview_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserSettings" ADD CONSTRAINT "UserSettings_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

