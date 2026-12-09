export type WorldId = 'SCIFI' | 'SCHOOL';
export type DifficultyMode = 'NORMAL' | 'NIGHTMARE';
export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CUSTOM';
export type ChoiceRiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';
export type MoodType = 'CALM' | 'TENSE' | 'DANGER' | 'MYSTERY' | 'VICTORY';
export type EndingType = 'NONE' | 'TRUE' | 'DARK' | 'SECRET' | 'BAD';
export type DiceOutcome = 'CRITICAL_FAIL' | 'FAIL' | 'SUCCESS' | 'CRITICAL_SUCCESS';

export interface NpcPresent {
  name: string;
  role: string;
  attitude: 'FRIENDLY' | 'NEUTRAL' | 'HOSTILE';
}

export interface GameChoice {
  id: string;
  text: string;
  riskLevel: ChoiceRiskLevel;
  requiredItem?: string | null;
  isSecret?: boolean;
}

export interface GameTurnResponse {
  narrative: string;
  npcDialogue?: string | null;
  imagePrompt: string;
  location: string;
  currentAct: 1 | 2 | 3;
  mood: MoodType;
  npcPresent?: NpcPresent | null;
  hpChange: number;
  sanityChange: number;
  statReason?: string;
  itemsAdded: string[];
  itemsRemoved: string[];
  newClue?: string | null;
  choices: GameChoice[];
  endingType?: EndingType;
}

export interface DiceRollResult {
  roll: number;
  modifier: number;
  total: number;
  bonusReason: string | null;
  outcome: DiceOutcome;
  label: string;
}

export interface CharacterClassDef {
  id: string;
  name: string;
  startingItem: string;
  bonus: string;
  keywords: string[];
}

export interface RolledCharacter {
  world: WorldId;
  characterClass: string;
  classDescription: string;
  startingItem: string;
  perk: string;
  flaw: string;
}

export interface CodexEntry {
  world: WorldId;
  worldTitle: string;
  endingType: Exclude<EndingType, 'NONE'>;
  title: string;
  condition: string;
  unlocked: boolean;
}

export interface WorldConfig {
  id: WorldId;
  title: string;
  subtitle: string;
  genre: string;
  summary: string;
  startingLocation: string;
  threatLabel: string;
  secretKeyName: string;
  acts: {
    act: 1 | 2 | 3;
    title: string;
    turns: string;
    objective: string;
  }[];
  endings: {
    type: Exclude<EndingType, 'NONE'>;
    title: string;
    condition: string;
  }[];
  classes: CharacterClassDef[];
  perks: string[];
  flaws: string[];
}
