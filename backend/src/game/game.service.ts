import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { DiceService } from './dice.service';
import { GeminiService } from './gemini.service';
import { WORLDS } from './data/worlds.data';
import { RANDOM_EVENTS, RandomEventDef } from './data/random-events.data';
import { StartGameDto } from './dto/start-game.dto';
import { ActionGameDto } from './dto/action-game.dto';
import {
  DiceRollResult,
  EndingType,
  GameChoice,
  NpcPresent,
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
            diceOutcome: null,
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
    const nextTurn = session.turn + 1;
    const expectedAct = computeActForTurn(nextTurn);

    // 1. Dice roll for MEDIUM, HIGH, CUSTOM
    let diceResult: DiceRollResult | null = null;
    if (this.diceService.shouldRollDice(dto.riskLevel)) {
      diceResult = this.diceService.rollD20();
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

    const currentInventory = safeParseJson<string[]>(session.inventory, []);
    const currentClues = safeParseJson<string[]>(session.clues, []);
    const recentTurns = [...session.turns].reverse();

    // 3. Call Gemini Game Master
    const aiResponse = await this.geminiService.generateNextTurn({
      playerName: session.playerName,
      world,
      characterClass: session.characterClass,
      classDescription: session.classDescription,
      perk: session.perk,
      flaw: session.flaw,
      hp: session.hp,
      sanity: session.sanity,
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

    // 4. Compute updated stats
    const newHp = clamp(session.hp + aiResponse.hpChange, 0, 100);
    const newSanity = clamp(session.sanity + aiResponse.sanityChange, 0, 100);
    const updatedInventory = this.applyInventoryChanges(
      currentInventory,
      aiResponse.itemsAdded,
      aiResponse.itemsRemoved,
    );
    const updatedClues =
      aiResponse.newClue && !currentClues.includes(aiResponse.newClue)
        ? [...currentClues, aiResponse.newClue]
        : currentClues;

    let endingType: EndingType = aiResponse.endingType || 'NONE';
    if (newHp <= 0 || newSanity <= 0) {
      endingType = 'BAD';
    } else if (nextTurn >= 15 && endingType === 'NONE') {
      endingType = updatedClues.length >= 3 ? 'TRUE' : 'DARK';
    }
    const isCompleted = endingType !== 'NONE';

    // 5. Persist in DB transaction
    const [savedTurn, updatedSession] = await this.prisma.$transaction([
      this.prisma.gameTurn.create({
        data: {
          sessionId: session.id,
          turnNumber: nextTurn,
          actionText: dto.actionText.trim(),
          riskLevel: dto.riskLevel,
          diceRoll: diceResult?.roll ?? null,
          diceOutcome: diceResult?.outcome ?? null,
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
          itemsAdded: JSON.stringify(aiResponse.itemsAdded),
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
      diceOutcome: t.diceOutcome,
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
    return {
      id: s.id,
      playerName: s.playerName,
      world: s.world as WorldId,
      worldTitle: WORLDS[s.world as WorldId]?.title ?? s.world,
      characterClass: s.characterClass,
      classDescription: s.classDescription,
      perk: s.perk,
      flaw: s.flaw,
      hp: s.hp,
      sanity: s.sanity,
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
