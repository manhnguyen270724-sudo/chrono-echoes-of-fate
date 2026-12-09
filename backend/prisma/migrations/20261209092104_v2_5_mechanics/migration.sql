-- AlterTable
ALTER TABLE "GameTurn" ADD COLUMN "npcDialogue" TEXT;

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_GameSession" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "playerName" TEXT NOT NULL,
    "world" TEXT NOT NULL,
    "difficulty" TEXT NOT NULL DEFAULT 'NORMAL',
    "characterClass" TEXT NOT NULL,
    "classDescription" TEXT NOT NULL,
    "perk" TEXT NOT NULL,
    "flaw" TEXT NOT NULL,
    "hp" INTEGER NOT NULL DEFAULT 100,
    "sanity" INTEGER NOT NULL DEFAULT 100,
    "threatLevel" INTEGER NOT NULL DEFAULT 0,
    "echoCharges" INTEGER NOT NULL DEFAULT 2,
    "echoSnapshot" TEXT,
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
INSERT INTO "new_GameSession" ("characterClass", "classDescription", "clues", "createdAt", "currentAct", "endingType", "flaw", "hasSecretKey", "hp", "id", "inventory", "isCompleted", "location", "mood", "perk", "playerName", "sanity", "threatLevel", "turn", "updatedAt", "usedEvents", "world") SELECT "characterClass", "classDescription", "clues", "createdAt", "currentAct", "endingType", "flaw", "hasSecretKey", "hp", "id", "inventory", "isCompleted", "location", "mood", "perk", "playerName", "sanity", "threatLevel", "turn", "updatedAt", "usedEvents", "world" FROM "GameSession";
DROP TABLE "GameSession";
ALTER TABLE "new_GameSession" RENAME TO "GameSession";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
