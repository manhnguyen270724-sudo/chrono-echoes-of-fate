import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { DiceService } from './dice.service';
import { GeminiService } from './gemini.service';
import { matchConsumableEffect, WORLDS } from './data/worlds.data';
import { RANDOM_EVENTS, RandomEventDef } from './data/random-events.data';
import { StartGameDto } from './dto/start-game.dto';
import { ActionGameDto } from './dto/action-game.dto';
import {
  CodexEntry,
  DiceRollResult,
  DifficultyMode,
  EndingType,
  GameChoice,
  NpcPresent,
  RiskLevel,
  RolledCharacter,
  WorldId,
} from './game.types';

interface EchoSnapshot {
  hp: number;
  sanity: number;
  threatLevel: number;
  turn: number;
  currentAct: number;
  location: string;
  mood: string;
  inventory: string[];
  clues: string[];
  usedEvents: string[];
  hasSecretKey: boolean;
  actionText: string;
  riskLevel: RiskLevel;
  requiredItem: string | null;
}

function safeParseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function computeActForTurn(turn: number): 1 | 2 | 3 {
  if (turn <= 4) return 1;
  if (turn <= 9) return 2;
  return 3;
}

@Injectable()
export class GameService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly diceService: DiceService,
    private readonly geminiService: GeminiService,
  ) {}

  getWorlds() {
    return Object.values(WORLDS).map((w) => ({
      id: w.id,
      title: w.title,
      subtitle: w.subtitle,
      genre: w.genre,
      summary: w.summary,
      startingLocation: w.startingLocation,
      threatLabel: w.threatLabel,
      secretKeyName: w.secretKeyName,
      acts: w.acts,
      endings: w.endings,
    }));
  }

  async getCodex(): Promise<{
    unlockedCount: number;
    totalCount: number;
    entries: CodexEntry[];
  }> {
    const completed = await this.prisma.gameSession.findMany({
      where: { isCompleted: true, endingType: { not: 'NONE' } },
      select: { world: true, endingType: true },
    });

    const unlockedSet = new Set(
      completed.map((c) => `${c.world}:${c.endingType}`),
    );

    const entries: CodexEntry[] = [];
    for (const world of Object.values(WORLDS)) {
      for (const ending of world.endings) {
        entries.push({
          world: world.id,
          worldTitle: world.title,
          endingType: ending.type,
          title: ending.title,
          condition: ending.condition,
          unlocked: unlockedSet.has(`${world.id}:${ending.type}`),
        });
      }
    }

    return {
      unlockedCount: entries.filter((e) => e.unlocked).length,
      totalCount: entries.length,
      entries,
    };
  }

  rollCharacter(world: WorldId): RolledCharacter {
    const config = WORLDS[world];
    const pickedClass =
      config.classes[Math.floor(Math.random() * config.classes.length)];
    const perk = config.perks[Math.floor(Math.random() * config.perks.length)];
    const flaw = config.flaws[Math.floor(Math.random() * config.flaws.length)];

    return {
      world,
      characterClass: pickedClass.name,
      classDescription: pickedClass.bonus,
      startingItem: pickedClass.startingItem,
      perk,
      flaw,
    };
  }

  async startGame(dto: StartGameDto) {
    const worldConfig = WORLDS[dto.world];
    if (!worldConfig) {
      throw new BadRequestException('Thế giới không hợp lệ.');
    }

    const difficulty: DifficultyMode = dto.difficulty || 'NORMAL';
    const isNightmare = difficulty === 'NIGHTMARE';

    const matchedClass = worldConfig.classes.find(
      (c) => c.name === dto.characterClass,
    );
    const startingItem =
      dto.startingItem?.trim() || matchedClass?.startingItem || 'Vật phẩm bí ẩn';
    const classDescription =
      dto.classDescription?.trim() || matchedClass?.bonus || '';

    const initialInventory = [startingItem];

    const aiResponse = await this.geminiService.generateOpeningTurn({
      playerName: dto.playerName.trim(),
      world: dto.world,
      characterClass: dto.characterClass,
      classDescription,
      perk: dto.perk,
      flaw: dto.flaw,
      inventory: initialInventory,
    });

    const baseStat = isNightmare ? 75 : 100;
    const hp = clamp(baseStat + aiResponse.hpChange, 0, 100);
    const sanity = clamp(baseStat + aiResponse.sanityChange, 0, 100);
    const initialThreat = isNightmare ? 15 : 10;
    const initialEcho = isNightmare ? 1 : 2;
    const inventory = this.applyInventoryChanges(
      initialInventory,
      aiResponse.itemsAdded,
      aiResponse.itemsRemoved,
    );
    const clues = aiResponse.newClue ? [aiResponse.newClue] : [];

    const created = await this.prisma.gameSession.create({
      data: {
        playerName: dto.playerName.trim(),
        world: dto.world,
        difficulty,
        characterClass: dto.characterClass,
        classDescription,
        perk: dto.perk,
        flaw: dto.flaw,
        hp,
        sanity,
        threatLevel: initialThreat,
        echoCharges: initialEcho,
        echoSnapshot: null,
        hasSecretKey: false,
        turn: 1,
        currentAct: 1,
        location: aiResponse.location || worldConfig.startingLocation,
        mood: aiResponse.mood || 'MYSTERY',
        inventory: JSON.stringify(inventory),
        clues: JSON.stringify(clues),
        usedEvents: JSON.stringify([]),
        endingType: 'NONE',
        isCompleted: false,
        turns: {
          create: {
            turnNumber: 1,
            actionText: null,
            riskLevel: null,
            diceRoll: null,
            diceModifier: 0,
            diceTotal: null,
            diceBonusReason: null,
            diceOutcome: null,
            threatChange: initialThreat,
            randomEvent: null,
            narrative: aiResponse.narrative,
            npcDialogue: aiResponse.npcDialogue ?? null,
            imagePrompt: aiResponse.imagePrompt,
            location: aiResponse.location || worldConfig.startingLocation,
            currentAct: 1,
            mood: aiResponse.mood || 'MYSTERY',
            npcPresent: aiResponse.npcPresent
              ? JSON.stringify(aiResponse.npcPresent)
              : null,
            hpChange: aiResponse.hpChange,
            sanityChange: aiResponse.sanityChange,
            statReason: aiResponse.statReason ?? null,
            itemsAdded: JSON.stringify(aiResponse.itemsAdded),
            itemsRemoved: JSON.stringify(aiResponse.itemsRemoved),
            newClue: aiResponse.newClue ?? null,
            choices: JSON.stringify(aiResponse.choices),
            endingType: 'NONE',
          },
        },
      },
      include: {
        turns: {
          orderBy: { turnNumber: 'asc' },
        },
      },
    });

    const formatted = this.formatSession(created);
    return {
      sessionId: formatted.id,
      session: formatted,
      currentTurn: formatted.turns[formatted.turns.length - 1],
    };
  }

  async takeAction(dto: ActionGameDto, allowSnapshotSave = true) {
    const session = await this.prisma.gameSession.findUnique({
      where: { id: dto.sessionId },
      include: {
        turns: {
          orderBy: { turnNumber: 'desc' },
          take: 5,
        },
      },
    });

    if (!session) {
      throw new NotFoundException('Không tìm thấy phiên chơi.');
    }

    if (session.isCompleted) {
      throw new BadRequestException(
        'Phiên chơi này đã đi đến hồi kết. Hãy bắt đầu hành trình mới!',
      );
    }

    const world = session.world as WorldId;
    const difficulty = (session.difficulty as DifficultyMode) || 'NORMAL';
    const worldConfig = WORLDS[world];
    const nextTurn = session.turn + 1;
    const expectedAct = computeActForTurn(nextTurn);
    const currentInventory = safeParseJson<string[]>(session.inventory, []);
    const currentClues = safeParseJson<string[]>(session.clues, []);
    const currentUsedEvents = safeParseJson<string[]>(session.usedEvents, []);

    // Snapshot pre-action state for Echo Reroll ("Đảo Chiều")
    const preSnapshot: EchoSnapshot = {
      hp: session.hp,
      sanity: session.sanity,
      threatLevel: session.threatLevel,
      turn: session.turn,
      currentAct: session.currentAct,
      location: session.location,
      mood: session.mood,
      inventory: [...currentInventory],
      clues: [...currentClues],
      usedEvents: [...currentUsedEvents],
      hasSecretKey: session.hasSecretKey,
      actionText: dto.actionText.trim(),
      riskLevel: dto.riskLevel,
      requiredItem: dto.requiredItem ?? null,
    };

    // 1. Compute real D20 modifiers from item, class, QTE skill check, sanity & threat
    let diceResult: DiceRollResult | null = null;
    if (this.diceService.shouldRollDice(dto.riskLevel)) {
      const { modifier, reason } = this.computeDiceModifier({
        world,
        characterClass: session.characterClass,
        sanity: session.sanity,
        threatLevel: session.threatLevel,
        inventory: currentInventory,
        actionText: dto.actionText,
        requiredItem: dto.requiredItem ?? null,
        skillBonus: dto.skillBonus ?? 0,
        skillLabel: dto.skillLabel ?? null,
      });
      diceResult = this.diceService.rollD20(modifier, reason, difficulty);
    }

    // 2. 35% chance to trigger an unused random event
    const usedEvents = [...currentUsedEvents];
    let triggeredEvent: RandomEventDef | null = null;
    if (Math.random() < 0.35) {
      const pool = RANDOM_EVENTS[world].filter(
        (ev) => !usedEvents.includes(ev.id),
      );
      if (pool.length > 0) {
        triggeredEvent = pool[Math.floor(Math.random() * pool.length)];
        usedEvents.push(triggeredEvent.id);
      }
    }

    // 3. Compute Threat Clock delta
    const threatChange = this.computeThreatDelta(
      dto.riskLevel,
      diceResult,
      difficulty,
    );
    const newThreatLevel = clamp(session.threatLevel + threatChange, 0, 100);

    const recentTurns = [...session.turns].reverse();

    // 4. Call Gemini Game Master
    const aiResponse = await this.geminiService.generateNextTurn({
      playerName: session.playerName,
      world,
      characterClass: session.characterClass,
      classDescription: session.classDescription,
      perk: session.perk,
      flaw: session.flaw,
      hp: session.hp,
      sanity: session.sanity,
      threatLevel: newThreatLevel,
      hasSecretKey: session.hasSecretKey,
      turn: nextTurn,
      expectedAct,
      location: session.location,
      inventory: currentInventory,
      clues: currentClues,
      recentTurns: recentTurns.map((t) => ({
        turnNumber: t.turnNumber,
        actionText: t.actionText,
        diceRoll: t.diceRoll,
        diceOutcome: t.diceOutcome,
        randomEvent: t.randomEvent,
        narrative: t.narrative,
        location: t.location,
      })),
      actionText: dto.actionText.trim(),
      riskLevel: dto.riskLevel,
      diceResult,
      randomEvent: triggeredEvent?.description ?? null,
    });

    // 5. Compute updated stats & Secret Key unlock
    const newHp = clamp(session.hp + aiResponse.hpChange, 0, 100);
    const newSanity = clamp(session.sanity + aiResponse.sanityChange, 0, 100);

    const itemsAdded = [...aiResponse.itemsAdded];
    let hasSecretKey = session.hasSecretKey;

    if (
      !hasSecretKey &&
      expectedAct === 2 &&
      diceResult?.outcome === 'CRITICAL_SUCCESS'
    ) {
      hasSecretKey = true;
      if (!itemsAdded.includes(worldConfig.secretKeyName)) {
        itemsAdded.push(worldConfig.secretKeyName);
      }
    }

    const updatedInventory = this.applyInventoryChanges(
      currentInventory,
      itemsAdded,
      aiResponse.itemsRemoved,
    );

    if (
      !hasSecretKey &&
      updatedInventory.some(
        (i) => i.toLowerCase() === worldConfig.secretKeyName.toLowerCase(),
      )
    ) {
      hasSecretKey = true;
    }

    const updatedClues =
      aiResponse.newClue && !currentClues.includes(aiResponse.newClue)
        ? [...currentClues, aiResponse.newClue]
        : currentClues;

    let endingType: EndingType = aiResponse.endingType || 'NONE';
    if (newHp <= 0 || newSanity <= 0) {
      endingType = 'BAD';
    } else if (nextTurn >= 15 && endingType === 'NONE') {
      if (hasSecretKey) {
        endingType = 'SECRET';
      } else {
        endingType = updatedClues.length >= 3 ? 'TRUE' : 'DARK';
      }
    }
    const isCompleted = endingType !== 'NONE';

    const canRerollThisTurn =
      allowSnapshotSave &&
      diceResult !== null &&
      (diceResult.outcome === 'FAIL' || diceResult.outcome === 'CRITICAL_FAIL');

    // 6. Persist in DB transaction
    const [savedTurn, updatedSession] = await this.prisma.$transaction([
      this.prisma.gameTurn.create({
        data: {
          sessionId: session.id,
          turnNumber: nextTurn,
          actionText: dto.actionText.trim(),
          riskLevel: dto.riskLevel,
          diceRoll: diceResult?.roll ?? null,
          diceModifier: diceResult?.modifier ?? 0,
          diceTotal: diceResult?.total ?? null,
          diceBonusReason: diceResult?.bonusReason ?? null,
          diceOutcome: diceResult?.outcome ?? null,
          threatChange,
          randomEvent: triggeredEvent?.description ?? null,
          narrative: aiResponse.narrative,
          npcDialogue: aiResponse.npcDialogue ?? null,
          imagePrompt: aiResponse.imagePrompt,
          location: aiResponse.location || session.location,
          currentAct: aiResponse.currentAct || expectedAct,
          mood: aiResponse.mood || 'TENSE',
          npcPresent: aiResponse.npcPresent
            ? JSON.stringify(aiResponse.npcPresent)
            : null,
          hpChange: aiResponse.hpChange,
          sanityChange: aiResponse.sanityChange,
          statReason: aiResponse.statReason ?? null,
          itemsAdded: JSON.stringify(itemsAdded),
          itemsRemoved: JSON.stringify(aiResponse.itemsRemoved),
          newClue: aiResponse.newClue ?? null,
          choices: JSON.stringify(isCompleted ? [] : aiResponse.choices),
          endingType,
        },
      }),
      this.prisma.gameSession.update({
        where: { id: session.id },
        data: {
          hp: newHp,
          sanity: newSanity,
          threatLevel: newThreatLevel,
          echoSnapshot: canRerollThisTurn ? JSON.stringify(preSnapshot) : null,
          hasSecretKey,
          turn: nextTurn,
          currentAct: aiResponse.currentAct || expectedAct,
          location: aiResponse.location || session.location,
          mood: aiResponse.mood || 'TENSE',
          inventory: JSON.stringify(updatedInventory),
          clues: JSON.stringify(updatedClues),
          usedEvents: JSON.stringify(usedEvents),
          endingType,
          isCompleted,
        },
      }),
    ]);

    const fullSession = await this.getSession(updatedSession.id);
    return {
      session: fullSession,
      currentTurn: this.formatTurn(savedTurn),
      diceResult,
      randomEvent: triggeredEvent?.description ?? null,
    };
  }

  async echoReroll(sessionId: string) {
    const session = await this.prisma.gameSession.findUnique({
      where: { id: sessionId },
      include: {
        turns: {
          orderBy: { turnNumber: 'desc' },
          take: 1,
        },
      },
    });

    if (!session) {
      throw new NotFoundException('Không tìm thấy phiên chơi.');
    }
    if (session.echoCharges <= 0) {
      throw new BadRequestException('Bạn đã hết điểm Đảo Chiều (Echo)!');
    }
    if (!session.echoSnapshot || session.turns.length === 0) {
      throw new BadRequestException(
        'Không thể Đảo Chiều lượt này (chỉ dùng được ngay sau lượt tung D20 thất bại).',
      );
    }

    const snap = safeParseJson<EchoSnapshot | null>(session.echoSnapshot, null);
    if (!snap) {
      throw new BadRequestException('Dữ liệu Đảo Chiều không hợp lệ.');
    }

    const failedTurn = session.turns[0];

    // Revert failed turn, consume 1 Echo charge and 10 Sanity
    await this.prisma.$transaction([
      this.prisma.gameTurn.delete({ where: { id: failedTurn.id } }),
      this.prisma.gameSession.update({
        where: { id: session.id },
        data: {
          hp: snap.hp,
          sanity: Math.max(1, snap.sanity - 10),
          threatLevel: snap.threatLevel,
          turn: snap.turn,
          currentAct: snap.currentAct,
          location: snap.location,
          mood: snap.mood,
          inventory: JSON.stringify(snap.inventory),
          clues: JSON.stringify(snap.clues),
          usedEvents: JSON.stringify(snap.usedEvents),
          hasSecretKey: snap.hasSecretKey,
          echoCharges: session.echoCharges - 1,
          echoSnapshot: null,
          endingType: 'NONE',
          isCompleted: false,
        },
      }),
    ]);

    // Re-roll the same action with +2 Echo Time Reversal bonus
    return this.takeAction(
      {
        sessionId,
        actionText: snap.actionText,
        riskLevel: snap.riskLevel,
        requiredItem: snap.requiredItem,
        skillBonus: 2,
        skillLabel: 'Đảo Chiều Thời Gian',
      },
      false,
    );
  }

  async useItem(sessionId: string, itemName: string) {
    const session = await this.prisma.gameSession.findUnique({
      where: { id: sessionId },
    });
    if (!session) {
      throw new NotFoundException('Không tìm thấy phiên chơi.');
    }
    if (session.isCompleted) {
      throw new BadRequestException('Phiên chơi đã kết thúc.');
    }

    const inventory = safeParseJson<string[]>(session.inventory, []);
    const targetIdx = inventory.findIndex(
      (i) => i.trim().toLowerCase() === itemName.trim().toLowerCase(),
    );
    if (targetIdx === -1) {
      throw new BadRequestException('Vật phẩm không có trong túi đồ.');
    }

    const effect = matchConsumableEffect(inventory[targetIdx]);
    if (!effect) {
      throw new BadRequestException(
        'Vật phẩm này là đạo cụ cốt truyện, không thể tiêu hao trực tiếp.',
      );
    }

    const updatedInventory = inventory.filter((_, idx) => idx !== targetIdx);
    const newHp = clamp(session.hp + effect.hpDelta, 0, 100);
    const newSanity = clamp(session.sanity + effect.sanityDelta, 0, 100);
    const newThreat = clamp(session.threatLevel + effect.threatDelta, 0, 100);

    await this.prisma.gameSession.update({
      where: { id: sessionId },
      data: {
        hp: newHp,
        sanity: newSanity,
        threatLevel: newThreat,
        inventory: JSON.stringify(updatedInventory),
      },
    });

    const fullSession = await this.getSession(sessionId);
    return {
      session: fullSession,
      message: effect.message,
      hpDelta: effect.hpDelta,
      sanityDelta: effect.sanityDelta,
      threatDelta: effect.threatDelta,
    };
  }

  async getSession(sessionId: string) {
    const session = await this.prisma.gameSession.findUnique({
      where: { id: sessionId },
      include: {
        turns: {
          orderBy: { turnNumber: 'asc' },
        },
      },
    });

    if (!session) {
      throw new NotFoundException('Không tìm thấy bản lưu này.');
    }

    return this.formatSession(session);
  }

  async getSaves() {
    const sessions = await this.prisma.gameSession.findMany({
      orderBy: { updatedAt: 'desc' },
      take: 20,
    });

    return sessions.map((s) => ({
      id: s.id,
      playerName: s.playerName,
      world: s.world as WorldId,
      worldTitle: WORLDS[s.world as WorldId]?.title ?? s.world,
      difficulty: (s.difficulty as DifficultyMode) || 'NORMAL',
      characterClass: s.characterClass,
      hp: s.hp,
      sanity: s.sanity,
      threatLevel: s.threatLevel,
      echoCharges: s.echoCharges,
      hasSecretKey: s.hasSecretKey,
      turn: s.turn,
      currentAct: s.currentAct,
      location: s.location,
      mood: s.mood,
      endingType: s.endingType as EndingType,
      isCompleted: s.isCompleted,
      createdAt: s.createdAt,
      updatedAt: s.updatedAt,
    }));
  }

  async deleteSession(sessionId: string) {
    const existing = await this.prisma.gameSession.findUnique({
      where: { id: sessionId },
    });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy bản lưu cần xóa.');
    }
    await this.prisma.gameSession.delete({ where: { id: sessionId } });
    return { deleted: true, sessionId };
  }

  private computeDiceModifier(params: {
    world: WorldId;
    characterClass: string;
    sanity: number;
    threatLevel: number;
    inventory: string[];
    actionText: string;
    requiredItem: string | null;
    skillBonus: number;
    skillLabel: string | null;
  }): { modifier: number; reason: string | null } {
    let modifier = 0;
    const reasons: string[] = [];
    const lowerAction = params.actionText.toLowerCase();
    const invLower = new Set(params.inventory.map((i) => i.trim().toLowerCase()));

    if (
      params.requiredItem &&
      invLower.has(params.requiredItem.trim().toLowerCase())
    ) {
      modifier += 3;
      reasons.push(`+3 ${params.requiredItem}`);
    }

    const classDef = WORLDS[params.world].classes.find(
      (c) => c.name === params.characterClass,
    );
    if (
      classDef &&
      classDef.keywords.some((kw) => lowerAction.includes(kw))
    ) {
      modifier += 2;
      reasons.push('+2 Sở trường');
    }

    if (params.skillBonus !== 0) {
      const clampedSkill = clamp(params.skillBonus, -4, 5);
      modifier += clampedSkill;
      const sign = clampedSkill > 0 ? '+' : '';
      reasons.push(
        `${sign}${clampedSkill} ${params.skillLabel || 'Kỹ năng QTE'}`,
      );
    }

    if (params.sanity < 35) {
      modifier -= 2;
      reasons.push('-2 Hoảng loạn');
    }

    if (params.threatLevel >= 80) {
      modifier -= 1;
      reasons.push('-1 Áp lực cao');
    }

    return {
      modifier,
      reason: reasons.length > 0 ? reasons.join(', ') : null,
    };
  }

  private computeThreatDelta(
    riskLevel: RiskLevel,
    diceResult: DiceRollResult | null,
    difficulty: DifficultyMode,
  ): number {
    const extra = difficulty === 'NIGHTMARE' ? 4 : 0;
    if (riskLevel === 'LOW') {
      return 14 + extra;
    }
    if (!diceResult) return 6 + extra;
    switch (diceResult.outcome) {
      case 'CRITICAL_SUCCESS':
        return -8;
      case 'SUCCESS':
        return 4 + extra;
      case 'FAIL':
        return 10 + extra;
      case 'CRITICAL_FAIL':
        return 16 + extra;
    }
  }

  private applyInventoryChanges(
    current: string[],
    added: string[],
    removed: string[],
  ): string[] {
    const removedSet = new Set(removed.map((i) => i.trim().toLowerCase()));
    const next = current.filter(
      (item) => !removedSet.has(item.trim().toLowerCase()),
    );
    for (const item of added) {
      const clean = item.trim();
      if (
        clean &&
        !next.some((existing) => existing.toLowerCase() === clean.toLowerCase())
      ) {
        next.push(clean);
      }
    }
    return next;
  }

  private formatTurn(t: any) {
    return {
      id: t.id,
      turnNumber: t.turnNumber,
      actionText: t.actionText,
      riskLevel: t.riskLevel,
      diceRoll: t.diceRoll,
      diceModifier: t.diceModifier ?? 0,
      diceTotal: t.diceTotal ?? t.diceRoll,
      diceBonusReason: t.diceBonusReason ?? null,
      diceOutcome: t.diceOutcome,
      threatChange: t.threatChange ?? 0,
      randomEvent: t.randomEvent,
      narrative: t.narrative,
      npcDialogue: t.npcDialogue ?? null,
      imagePrompt: t.imagePrompt,
      location: t.location,
      currentAct: t.currentAct,
      mood: t.mood,
      npcPresent: safeParseJson<NpcPresent | null>(t.npcPresent, null),
      hpChange: t.hpChange,
      sanityChange: t.sanityChange,
      statReason: t.statReason,
      itemsAdded: safeParseJson<string[]>(t.itemsAdded, []),
      itemsRemoved: safeParseJson<string[]>(t.itemsRemoved, []),
      newClue: t.newClue,
      choices: safeParseJson<GameChoice[]>(t.choices, []),
      endingType: t.endingType as EndingType,
      createdAt: t.createdAt,
    };
  }

  private formatSession(s: any) {
    const worldCfg = WORLDS[s.world as WorldId];
    return {
      id: s.id,
      playerName: s.playerName,
      world: s.world as WorldId,
      worldTitle: worldCfg?.title ?? s.world,
      difficulty: (s.difficulty as DifficultyMode) || 'NORMAL',
      threatLabel: worldCfg?.threatLabel ?? 'Áp lực',
      secretKeyName: worldCfg?.secretKeyName ?? 'Chìa khóa Bí mật',
      characterClass: s.characterClass,
      classDescription: s.classDescription,
      perk: s.perk,
      flaw: s.flaw,
      hp: s.hp,
      sanity: s.sanity,
      threatLevel: s.threatLevel ?? 0,
      echoCharges: s.echoCharges ?? 0,
      canEchoReroll: Boolean(s.echoSnapshot) && (s.echoCharges ?? 0) > 0,
      hasSecretKey: Boolean(s.hasSecretKey),
      turn: s.turn,
      currentAct: s.currentAct,
      location: s.location,
      mood: s.mood,
      inventory: safeParseJson<string[]>(s.inventory, []),
      clues: safeParseJson<string[]>(s.clues, []),
      endingType: s.endingType as EndingType,
      isCompleted: s.isCompleted,
      createdAt: s.createdAt,
      updatedAt: s.updatedAt,
      turns: (s.turns ?? []).map((t: any) => this.formatTurn(t)),
    };
  }
}
