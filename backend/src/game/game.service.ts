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
  DiceRollResult,
  EndingType,
  GameChoice,
  NpcPresent,
  RiskLevel,
  RolledCharacter,
  WorldId,
} from './game.types';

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

    const hp = clamp(100 + aiResponse.hpChange, 0, 100);
    const sanity = clamp(100 + aiResponse.sanityChange, 0, 100);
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
        characterClass: dto.characterClass,
        classDescription,
        perk: dto.perk,
        flaw: dto.flaw,
        hp,
        sanity,
        threatLevel: 10,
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
            threatChange: 10,
            randomEvent: null,
            narrative: aiResponse.narrative,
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

  async takeAction(dto: ActionGameDto) {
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
    const worldConfig = WORLDS[world];
    const nextTurn = session.turn + 1;
    const expectedAct = computeActForTurn(nextTurn);
    const currentInventory = safeParseJson<string[]>(session.inventory, []);
    const currentClues = safeParseJson<string[]>(session.clues, []);

    // 1. Compute real D20 modifiers from item, class/perk, sanity & threat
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
      });
      diceResult = this.diceService.rollD20(modifier, reason);
    }

    // 2. 35% chance to trigger an unused random event
    const usedEvents = safeParseJson<string[]>(session.usedEvents, []);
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
    const threatChange = this.computeThreatDelta(dto.riskLevel, diceResult);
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

    // Unlock Secret Key on Act 2 Critical Success or discovering the secret item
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
      characterClass: s.characterClass,
      hp: s.hp,
      sanity: s.sanity,
      threatLevel: s.threatLevel,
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
  }): { modifier: number; reason: string | null } {
    let modifier = 0;
    const reasons: string[] = [];
    const lowerAction = params.actionText.toLowerCase();
    const invLower = new Set(params.inventory.map((i) => i.trim().toLowerCase()));

    // +3 if player owns the choice's required item
    if (
      params.requiredItem &&
      invLower.has(params.requiredItem.trim().toLowerCase())
    ) {
      modifier += 3;
      reasons.push(`+3 ${params.requiredItem}`);
    }

    // +2 if action matches character class specialty keywords
    const classDef = WORLDS[params.world].classes.find(
      (c) => c.name === params.characterClass,
    );
    if (
      classDef &&
      classDef.keywords.some((kw) => lowerAction.includes(kw))
    ) {
      modifier += 2;
      reasons.push(`+2 Sở trường`);
    }

    // -2 if sanity is critically low
    if (params.sanity < 35) {
      modifier -= 2;
      reasons.push('-2 Hoảng loạn');
    }

    // -1 if threat clock is very high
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
  ): number {
    if (riskLevel === 'LOW') {
      return 14; // Playing safe lets the clock close in
    }
    if (!diceResult) return 6;
    switch (diceResult.outcome) {
      case 'CRITICAL_SUCCESS':
        return -8; // Breakthrough buys time
      case 'SUCCESS':
        return 4;
      case 'FAIL':
        return 10;
      case 'CRITICAL_FAIL':
        return 16;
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
      threatLabel: worldCfg?.threatLabel ?? 'Áp lực',
      secretKeyName: worldCfg?.secretKeyName ?? 'Chìa khóa Bí mật',
      characterClass: s.characterClass,
      classDescription: s.classDescription,
      perk: s.perk,
      flaw: s.flaw,
      hp: s.hp,
      sanity: s.sanity,
      threatLevel: s.threatLevel ?? 0,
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
