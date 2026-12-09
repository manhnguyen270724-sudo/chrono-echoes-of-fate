-- CreateTable
CREATE TABLE "GameSession" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "playerName" TEXT NOT NULL,
    "world" TEXT NOT NULL,
    "characterClass" TEXT NOT NULL,
    "classDescription" TEXT NOT NULL,
    "perk" TEXT NOT NULL,
    "flaw" TEXT NOT NULL,
    "hp" INTEGER NOT NULL DEFAULT 100,
    "sanity" INTEGER NOT NULL DEFAULT 100,
    "turn" INTEGER NOT NULL DEFAULT 1,
    "currentAct" INTEGER NOT NULL DEFAULT 1,
    "location" TEXT NOT NULL,
    "mood" TEXT NOT NULL DEFAULT 'CALM',
    "inventory" TEXT NOT NULL DEFAULT '[]',
    "clues" TEXT NOT NULL DEFAULT '[]',
    "usedEvents" TEXT NOT NULL DEFAULT '[]',
    "endingType" TEXT NOT NULL DEFAULT 'NONE',
    "isCompleted" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "GameTurn" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "turnNumber" INTEGER NOT NULL,
    "actionText" TEXT,
    "riskLevel" TEXT,
    "diceRoll" INTEGER,
    "diceOutcome" TEXT,
    "randomEvent" TEXT,
    "narrative" TEXT NOT NULL,
    "imagePrompt" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "currentAct" INTEGER NOT NULL,
    "mood" TEXT NOT NULL,
    "npcPresent" TEXT,
    "hpChange" INTEGER NOT NULL DEFAULT 0,
    "sanityChange" INTEGER NOT NULL DEFAULT 0,
    "statReason" TEXT,
    "itemsAdded" TEXT NOT NULL DEFAULT '[]',
    "itemsRemoved" TEXT NOT NULL DEFAULT '[]',
    "newClue" TEXT,
    "choices" TEXT NOT NULL DEFAULT '[]',
    "endingType" TEXT NOT NULL DEFAULT 'NONE',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "GameTurn_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "GameSession" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "GameTurn_sessionId_turnNumber_idx" ON "GameTurn"("sessionId", "turnNumber");
