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

export interface DiceRollResult {
  roll: number;
  modifier: number;
  total: number;
  bonusReason: string | null;
  outcome: DiceOutcome;
  label: string;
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

export interface CodexResponse {
  unlockedCount: number;
  totalCount: number;
  entries: CodexEntry[];
}

export interface GameTurn {
  id: string;
  turnNumber: number;
  actionText: string | null;
  riskLevel: RiskLevel | null;
  diceRoll: number | null;
  diceModifier: number;
  diceTotal: number | null;
  diceBonusReason: string | null;
  diceOutcome: DiceOutcome | null;
  threatChange: number;
  randomEvent: string | null;
  narrative: string;
  npcDialogue: string | null;
  imagePrompt: string;
  location: string;
  currentAct: 1 | 2 | 3;
  mood: MoodType;
  npcPresent: NpcPresent | null;
  hpChange: number;
  sanityChange: number;
  statReason: string | null;
  itemsAdded: string[];
  itemsRemoved: string[];
  newClue: string | null;
  choices: GameChoice[];
  endingType: EndingType;
  createdAt: string;
}

export interface GameSession {
  id: string;
  playerName: string;
  world: WorldId;
  worldTitle: string;
  difficulty: DifficultyMode;
  threatLabel: string;
  secretKeyName: string;
  characterClass: string;
  classDescription: string;
  perk: string;
  flaw: string;
  hp: number;
  sanity: number;
  threatLevel: number;
  echoCharges: number;
  canEchoReroll: boolean;
  hasSecretKey: boolean;
  turn: number;
  currentAct: 1 | 2 | 3;
  location: string;
  mood: MoodType;
  inventory: string[];
  clues: string[];
  endingType: EndingType;
  isCompleted: boolean;
  createdAt: string;
  updatedAt: string;
  turns: GameTurn[];
}

export interface SaveSummary {
  id: string;
  playerName: string;
  world: WorldId;
  worldTitle: string;
  difficulty: DifficultyMode;
  characterClass: string;
  hp: number;
  sanity: number;
  threatLevel: number;
  echoCharges: number;
  hasSecretKey: boolean;
  turn: number;
  currentAct: number;
  location: string;
  mood: MoodType;
  endingType: EndingType;
  isCompleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StartGamePayload {
  playerName: string;
  world: WorldId;
  difficulty: DifficultyMode;
  characterClass: string;
  classDescription?: string;
  startingItem?: string;
  perk: string;
  flaw: string;
}

export interface ActionResponse {
  session: GameSession;
  currentTurn: GameTurn;
  diceResult: DiceRollResult | null;
  randomEvent: string | null;
}

export interface UseItemResponse {
  session: GameSession;
  message: string;
  hpDelta: number;
  sanityDelta: number;
  threatDelta: number;
}
