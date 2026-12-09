-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_GameSession" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "playerName" TEXT NOT NULL,
    "world" TEXT NOT NULL,
    "characterClass" TEXT NOT NULL,
    "classDescription" TEXT NOT NULL,
    "perk" TEXT NOT NULL,
    "flaw" TEXT NOT NULL,
    "hp" INTEGER NOT NULL DEFAULT 100,
    "sanity" INTEGER NOT NULL DEFAULT 100,
    "threatLevel" INTEGER NOT NULL DEFAULT 0,
    "hasSecretKey" BOOLEAN NOT NULL DEFAULT false,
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
INSERT INTO "new_GameSession" ("characterClass", "classDescription", "clues", "createdAt", "currentAct", "endingType", "flaw", "hp", "id", "inventory", "isCompleted", "location", "mood", "perk", "playerName", "sanity", "turn", "updatedAt", "usedEvents", "world") SELECT "characterClass", "classDescription", "clues", "createdAt", "currentAct", "endingType", "flaw", "hp", "id", "inventory", "isCompleted", "location", "mood", "perk", "playerName", "sanity", "turn", "updatedAt", "usedEvents", "world" FROM "GameSession";
DROP TABLE "GameSession";
ALTER TABLE "new_GameSession" RENAME TO "GameSession";
CREATE TABLE "new_GameTurn" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "turnNumber" INTEGER NOT NULL,
    "actionText" TEXT,
    "riskLevel" TEXT,
    "diceRoll" INTEGER,
    "diceModifier" INTEGER NOT NULL DEFAULT 0,
    "diceTotal" INTEGER,
    "diceBonusReason" TEXT,
    "diceOutcome" TEXT,
    "threatChange" INTEGER NOT NULL DEFAULT 0,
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
INSERT INTO "new_GameTurn" ("actionText", "choices", "createdAt", "currentAct", "diceOutcome", "diceRoll", "endingType", "hpChange", "id", "imagePrompt", "itemsAdded", "itemsRemoved", "location", "mood", "narrative", "newClue", "npcPresent", "randomEvent", "riskLevel", "sanityChange", "sessionId", "statReason", "turnNumber") SELECT "actionText", "choices", "createdAt", "currentAct", "diceOutcome", "diceRoll", "endingType", "hpChange", "id", "imagePrompt", "itemsAdded", "itemsRemoved", "location", "mood", "narrative", "newClue", "npcPresent", "randomEvent", "riskLevel", "sanityChange", "sessionId", "statReason", "turnNumber" FROM "GameTurn";
DROP TABLE "GameTurn";
ALTER TABLE "new_GameTurn" RENAME TO "GameTurn";
CREATE INDEX "GameTurn_sessionId_turnNumber_idx" ON "GameTurn"("sessionId", "turnNumber");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
