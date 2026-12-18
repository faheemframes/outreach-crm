-- CreateTable
CREATE TABLE "Prospect" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "companyName" TEXT NOT NULL,
    "website" TEXT,
    "industry" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "contactName" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "linkedinUrl" TEXT,
    "businessObservation" TEXT NOT NULL DEFAULT '',
    "identifiedProblem" TEXT NOT NULL DEFAULT '',
    "suggestedService" TEXT NOT NULL DEFAULT '',
    "analysisReasoning" TEXT NOT NULL DEFAULT '',
    "isHypothesis" BOOLEAN NOT NULL DEFAULT true,
    "contactChannel" TEXT NOT NULL DEFAULT 'LinkedIn',
    "status" TEXT NOT NULL DEFAULT 'New',
    "lastContactDate" DATETIME,
    "nextFollowUpDate" DATETIME,
    "nextActionNote" TEXT NOT NULL DEFAULT '',
    "isFictional" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Message" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "prospectId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "subject" TEXT,
    "content" TEXT NOT NULL,
    "generatedBy" TEXT NOT NULL DEFAULT 'mock',
    "status" TEXT NOT NULL DEFAULT 'draft',
    "sentAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Message_prospectId_fkey" FOREIGN KEY ("prospectId") REFERENCES "Prospect" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Activity" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "prospectId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Activity_prospectId_fkey" FOREIGN KEY ("prospectId") REFERENCES "Prospect" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "Prospect_status_idx" ON "Prospect"("status");

-- CreateIndex
CREATE INDEX "Prospect_industry_idx" ON "Prospect"("industry");

-- CreateIndex
CREATE INDEX "Prospect_nextFollowUpDate_idx" ON "Prospect"("nextFollowUpDate");

-- CreateIndex
CREATE INDEX "Message_prospectId_idx" ON "Message"("prospectId");

-- CreateIndex
CREATE INDEX "Activity_prospectId_idx" ON "Activity"("prospectId");
