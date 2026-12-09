import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenAI } from '@google/genai';
import { WORLDS } from './data/worlds.data';
import {
  DiceRollResult,
  EndingType,
  GameChoice,
  GameTurnResponse,
  MoodType,
  RiskLevel,
  WorldId,
} from './game.types';

export interface OpeningTurnInput {
  playerName: string;
  world: WorldId;
  characterClass: string;
  classDescription: string;
  perk: string;
  flaw: string;
  inventory: string[];
}

export interface NextTurnInput {
  playerName: string;
  world: WorldId;
  characterClass: string;
  classDescription: string;
  perk: string;
  flaw: string;
  hp: number;
  sanity: number;
  threatLevel: number;
  hasSecretKey: boolean;
  turn: number;
  expectedAct: 1 | 2 | 3;
  location: string;
  inventory: string[];
  clues: string[];
  recentTurns: {
    turnNumber: number;
    actionText: string | null;
    diceRoll: number | null;
    diceOutcome: string | null;
    randomEvent: string | null;
    narrative: string;
    location: string;
  }[];
  actionText: string;
  riskLevel: RiskLevel;
  diceResult: DiceRollResult | null;
  randomEvent: string | null;
}

const VALID_MOODS: MoodType[] = [
  'CALM',
  'TENSE',
  'DANGER',
  'MYSTERY',
  'VICTORY',
];
const VALID_ENDINGS: EndingType[] = ['NONE', 'TRUE', 'DARK', 'SECRET', 'BAD'];

const GAME_TURN_JSON_SCHEMA = {
  type: 'object',
  properties: {
    narrative: {
      type: 'string',
      description:
        'Đoạn mô tả bối cảnh tiếng Việt cực kỳ cô đọng, nhịp nhanh (45-75 từ, 2-3 câu ngắn gọn, không lan man).',
    },
    npcDialogue: {
      type: ['string', 'null'],
      description:
        '1 câu thoại trực tiếp đầy cá tính của NPC đang có mặt (không cần dấu ngoặc kép), hoặc null nếu không có NPC.',
    },
    imagePrompt: {
      type: 'string',
      description:
        'English visual description (20-35 words) of the current scene, atmospheric, cinematic, no text, no letters.',
    },
    location: {
      type: 'string',
      description: 'Tên địa điểm hiện tại bằng tiếng Việt ngắn gọn.',
    },
    currentAct: {
      type: 'integer',
      enum: [1, 2, 3],
      description: 'Hồi hiện tại (1, 2 hoặc 3).',
    },
    mood: {
      type: 'string',
      enum: ['CALM', 'TENSE', 'DANGER', 'MYSTERY', 'VICTORY'],
      description: 'Không khí chủ đạo của phân cảnh.',
    },
    npcPresent: {
      type: ['object', 'null'],
      properties: {
        name: { type: 'string' },
        role: { type: 'string' },
        attitude: {
          type: 'string',
          enum: ['FRIENDLY', 'NEUTRAL', 'HOSTILE'],
        },
      },
      required: ['name', 'role', 'attitude'],
      description: 'NPC đang có mặt trong cảnh hiện tại, hoặc null nếu không có.',
    },
    hpChange: {
      type: 'integer',
      minimum: -30,
      maximum: 20,
      description: 'Thay đổi Máu (-30 đến +20).',
    },
    sanityChange: {
      type: 'integer',
      minimum: -25,
      maximum: 15,
      description: 'Thay đổi Tinh thần (-25 đến +15).',
    },
    statReason: {
      type: 'string',
      description:
        'Lý do ngắn gọn thay đổi HP/Sanity (hoặc chuỗi rỗng nếu không đổi).',
    },
    itemsAdded: {
      type: 'array',
      items: { type: 'string' },
      description: 'Danh sách vật phẩm mới nhặt được trong lượt này.',
    },
    itemsRemoved: {
      type: 'array',
      items: { type: 'string' },
      description: 'Danh sách vật phẩm đã sử dụng hoặc bị mất trong lượt này.',
    },
    newClue: {
      type: ['string', 'null'],
      description: 'Manh mối cốt truyện mới phát hiện được (hoặc null).',
    },
    choices: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string', enum: ['A', 'B', 'C', 'D'] },
          text: { type: 'string' },
          riskLevel: { type: 'string', enum: ['LOW', 'MEDIUM', 'HIGH'] },
          requiredItem: { type: ['string', 'null'] },
          isSecret: { type: 'boolean' },
        },
        required: ['id', 'text', 'riskLevel'],
      },
      description: '3 đến 4 lựa chọn hành động tiếp theo cho người chơi.',
    },
    endingType: {
      type: 'string',
      enum: ['NONE', 'TRUE', 'DARK', 'SECRET', 'BAD'],
      description:
        'Loại kết cục nếu câu chuyện đã kết thúc, ngược lại là NONE.',
    },
  },
  required: [
    'narrative',
    'imagePrompt',
    'location',
    'currentAct',
    'mood',
    'hpChange',
    'sanityChange',
    'itemsAdded',
    'itemsRemoved',
    'choices',
    'endingType',
  ],
};

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

@Injectable()
export class GeminiService {
  private readonly logger = new Logger(GeminiService.name);
  private readonly client: GoogleGenAI | null;
  private readonly modelChain: string[];
  private readonly demoMode: boolean;

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>('GEMINI_API_KEY')?.trim();
    const configuredModel =
      this.configService.get<string>('GEMINI_MODEL')?.trim() ||
      'gemini-3.5-flash-lite';
    this.modelChain = Array.from(
      new Set([
        configuredModel,
        'gemini-3.5-flash-lite',
        'gemini-4-hydrogen',
        'gemini-3.1-flash-lite',
      ]),
    );
    this.demoMode =
      this.configService.get<string>('DEMO_MODE')?.toLowerCase() === 'true';

    if (apiKey && apiKey !== 'your_gemini_api_key_here') {
      this.client = new GoogleGenAI({ apiKey });
    } else {
      this.client = null;
      this.logger.warn(
        'GEMINI_API_KEY chưa được cấu hình. Hãy thêm key vào backend/.env (hoặc bật DEMO_MODE=true để thử nghiệm cục bộ).',
      );
    }
  }

  async generateOpeningTurn(input: OpeningTurnInput): Promise<GameTurnResponse> {
    if (!this.client) {
      if (this.demoMode) {
        return this.buildDemoOpeningTurn(input);
      }
      throw new ServiceUnavailableException(
        'Chưa cấu hình GEMINI_API_KEY trong backend/.env. Vui lòng thêm API Key từ Google AI Studio và khởi động lại backend.',
      );
    }

    const systemInstruction = this.buildSystemPrompt(input.world);
    const userPrompt = `
BẮT ĐẦU PHIÊN CHƠI MỚI (LƯỢT 1 - HỒI 1):
- Tên nhân vật: ${input.playerName}
- Xuất thân (Class): ${input.characterClass} (${input.classDescription})
- Nội tại (Perk): ${input.perk}
- Điểm yếu (Flaw): ${input.flaw}
- Túi đồ khởi đầu: ${input.inventory.join(', ')}

Hãy viết phân cảnh mở đầu thật sắc gọn, nhịp nhanh (45-75 từ, 2-3 câu ngắn) kèm 1 câu thoại ngắn ấn tượng của NPC (nếu có trong \`npcDialogue\`), đặt ngay tình huống kịch tính đầu tiên của Hồi 1, lồng ghép Xuất thân và Vật phẩm khởi đầu.
Đặt hpChange = 0, sanityChange = 0, endingType = "NONE", currentAct = 1, và đưa ra 3-4 lựa chọn đa dạng mức rủi ro (LOW, MEDIUM, HIGH), trong đó có ít nhất 1 lựa chọn tận dụng vật phẩm khởi đầu.
`.trim();

    return this.callGeminiWithRetry(systemInstruction, userPrompt, 1);
  }

  async generateNextTurn(input: NextTurnInput): Promise<GameTurnResponse> {
    if (!this.client) {
      if (this.demoMode) {
        return this.buildDemoNextTurn(input);
      }
      throw new ServiceUnavailableException(
        'Chưa cấu hình GEMINI_API_KEY trong backend/.env. Vui lòng thêm API Key từ Google AI Studio và khởi động lại backend.',
      );
    }

    const worldConfig = WORLDS[input.world];
    const systemInstruction = this.buildSystemPrompt(input.world);

    const historyText = input.recentTurns
      .map((t) => {
        const actionPart = t.actionText
          ? `Hành động: "${t.actionText}"${t.diceRoll ? ` [D20: ${t.diceRoll} - ${t.diceOutcome}]` : ''}`
          : 'Cảnh mở đầu';
        const eventPart = t.randomEvent ? ` | Biến cố: ${t.randomEvent}` : '';
        return `- Lượt ${t.turnNumber} (${t.location}) | ${actionPart}${eventPart}\n  Diễn biến: ${t.narrative.slice(0, 220)}...`;
      })
      .join('\n');

    const diceBlock = input.diceResult
      ? `KẾT QUẢ XÚC XẮC D20: Gieo ${input.diceResult.roll}${
          input.diceResult.modifier !== 0
            ? ` (${input.diceResult.modifier > 0 ? '+' : ''}${input.diceResult.modifier} từ ${input.diceResult.bonusReason}) = Tổng ${input.diceResult.total}`
            : ''
        }/20 → ${input.diceResult.outcome} (${input.diceResult.label}).
BẮT BUỘC phản ánh đúng kết quả xúc xắc này:
- CRITICAL_FAIL: Thất bại thảm hại, mất HP (-18 đến -30) hoặc Sanity (-15 đến -25).
- FAIL: Thất bại, gặp bất lợi (-5 đến -15 HP/Sanity).
- SUCCESS: Thành công gọn gàng, tiến triển tốt, có thể nhận manh mối/vật phẩm.
- CRITICAL_SUCCESS: Thành công xuất sắc, khám phá bí mật lớn hoặc nhận vật phẩm giá trị.`
      : 'Hành động rủi ro thấp (LOW) — an toàn về HP nhưng làm tăng áp lực thời gian/truy nã.';

    const eventBlock = input.randomEvent
      ? `BIẾN CỐ NGẪU NHIÊN KÍCH HOẠT: "${input.randomEvent}" — BẮT BUỘC lồng ghép kịch tính vào đoạn dẫn chuyện!`
      : 'Không có biến cố ngẫu nhiên.';

    const sanityWarning =
      input.sanity < 35
        ? `CẢNH BÁO TINH THẦN THẤP (Sanity ${input.sanity}/100): Hãy lồng ghép cảm giác hoang mang, ảo giác nhẹ hoặc âm thanh méo mó vào lời kể.`
        : '';

    const milestoneBlock = this.buildMilestoneGuidance(input, worldConfig.secretKeyName);

    const userPrompt = `
TRẠNG THÁI NHÂN VẬT HIỆN TẠI:
- Tên: ${input.playerName} | Class: ${input.characterClass}
- Perk: ${input.perk} | Flaw: ${input.flaw}
- HP: ${input.hp}/100 | Sanity: ${input.sanity}/100 | ${worldConfig.threatLabel}: ${input.threatLevel}%
- Chìa khóa Kết cục Bí mật (${worldConfig.secretKeyName}): ${input.hasSecretKey ? 'ĐÃ SỞ HỮU' : 'Chưa có'}
- Lượt hiện tại: ${input.turn}/14 | Hồi mục tiêu: Hồi ${input.expectedAct}
- Địa điểm trước đó: ${input.location}
- Túi đồ: ${input.inventory.length > 0 ? input.inventory.join(', ') : 'Trống'}
- Manh mối đã thu thập (${input.clues.length}): ${input.clues.length > 0 ? input.clues.join(' ; ') : 'Chưa có'}

LỊCH SỬ GẦN NHẤT:
${historyText}

HÀNH ĐỘNG LƯỢT ${input.turn}:
- Hành động: "${input.actionText}" (Mức rủi ro: ${input.riskLevel})
- ${diceBlock}
- ${eventBlock}
${sanityWarning}
- ${milestoneBlock}

Viết diễn biến lượt ${input.turn} cực kỳ cô đọng, nhịp nhanh (45-75 từ, 2-3 câu ngắn) kèm \`npcDialogue\` (nếu có NPC), trả về đúng JSON Schema.
`.trim();

    return this.callGeminiWithRetry(
      systemInstruction,
      userPrompt,
      input.expectedAct,
    );
  }

  private buildMilestoneGuidance(
    input: NextTurnInput,
    secretKeyName: string,
  ): string {
    if (input.turn === 4) {
      return 'MỐC CAO TRÀO HỒI 1 (Lượt 4): Tạo một tình huống thoát hiểm/chạm trán kịch tính khép lại Hồi 1 và mở đường sang Hồi 2.';
    }
    if (input.turn === 9) {
      return 'MỐC PLOT TWIST HỒI 2 (Lượt 9): BẮT BUỘC tạo một cú bất ngờ lớn (bị đồng minh phản bội hoặc phát hiện bí mật chấn động), đẩy câu chuyện sang Hồi 3.';
    }
    if (input.turn >= 12) {
      const secretNote = input.hasSecretKey
        ? `Người chơi ĐÃ SỞ HỮU [${secretKeyName}]! Nếu chưa kết thúc, hãy thêm 1 lựa chọn đặc biệt có "isSecret": true, "requiredItem": "${secretKeyName}" dẫn tới SECRET ENDING. Nếu người chơi vừa chọn hành động bí mật này, hãy chốt ngay endingType = "SECRET".`
        : 'Người chơi chưa có chìa khóa bí mật nên ưu tiên chốt TRUE (nếu đủ >=3 manh mối và thành công), DARK (nếu thỏa hiệp/thiếu manh mối), hoặc BAD (nếu thất bại thảm hại).';
      return `MỐC ĐẠI KẾT CỤC HỒI 3 (Lượt ${input.turn}/14): ${secretNote}`;
    }
    return `Đang ở Lượt ${input.turn} (Hồi ${input.expectedAct}). Giữ endingType = "NONE" (trừ khi HP/Sanity về 0).`;
  }

  private buildSystemPrompt(world: WorldId): string {
    const config = WORLDS[world];
    const actsText = config.acts
      .map((a) => `  + Hồi ${a.act} (${a.turns}) - ${a.title}: ${a.objective}`)
      .join('\n');
    const endingsText = config.endings
      .map((e) => `  + ${e.type} ENDING (${e.title}): ${e.condition}`)
      .join('\n');

    return `
Bạn là AI Game Master cho web game Visual Novel RPG **CHRONO: Echoes of Fate**.
Thế giới hiện tại: **${config.title}** (${config.subtitle} — ${config.genre}).

BỐI CẢNH:
${config.summary}

CẤU TRÚC 3 HỒI CHẶT CHẼ:
${actsText}

4 KẾT CỤC (ENDINGS):
${endingsText}

QUY TẮC BẮT BUỘC:
1. Viết bằng **tiếng Việt cực kỳ cô đọng, điện ảnh, nhịp nhanh** (**45–75 từ**, chỉ 2–3 câu ngắn gọn để người chơi đọc trong 5 giây và nghe TTS cực mượt). Khi có NPC, tách lời thoại trực tiếp vào trường \`npcDialogue\`. Xưng hô "bạn".
2. \`imagePrompt\` PHẢI bằng **tiếng Anh** (20–35 từ), mô tả rõ góc máy, ánh sáng, bối cảnh, nhân vật/vật thể chính, TUYỆT ĐỐI không chứa chữ (no text).
3. Tôn trọng tuyệt đối Class, Perk, Flaw, Túi đồ, ${config.threatLabel} và Kết quả D20.
4. Khi phù hợp, tạo lựa chọn có \`requiredItem\` khớp tên vật phẩm trong túi đồ để người chơi được cộng +3 D20.
5. Luôn cung cấp 3–4 lựa chọn hành động ngắn gọn, rõ đánh đổi rủi ro (LOW / MEDIUM / HIGH).
6. Trả về duy nhất một JSON hợp lệ khớp 100% schema.
`.trim();
  }

  private async callGeminiWithRetry(
    systemInstruction: string,
    userPrompt: string,
    fallbackAct: 1 | 2 | 3,
  ): Promise<GameTurnResponse> {
    let lastError: unknown;

    for (const model of this.modelChain) {
      try {
        const interaction = await this.client!.interactions.create({
          model,
          system_instruction: systemInstruction,
          input: userPrompt,
          response_format: GAME_TURN_JSON_SCHEMA,
          store: false,
          generation_config: {
            temperature: 0.85,
          },
        });

        const rawText = interaction.output_text?.trim();
        if (!rawText) {
          throw new Error(`Model ${model} trả về phản hồi rỗng.`);
        }

        const cleaned = rawText
          .replace(/^```json\s*/i, '')
          .replace(/^```\s*/i, '')
          .replace(/\s*```$/i, '')
          .trim();

        const parsed = JSON.parse(cleaned) as Partial<GameTurnResponse>;
        return this.normalizeResponse(parsed, fallbackAct);
      } catch (err) {
        lastError = err;
        this.logger.warn(
          `Gemini API model=${model} failed: ${
            err instanceof Error ? err.message : String(err)
          }`,
        );
      }
    }

    this.logger.error('All Gemini fallback models failed', lastError);
    throw new ServiceUnavailableException(
      'Không thể kết nối với AI Game Master (Gemini API). Vui lòng kiểm tra GEMINI_API_KEY hoặc thử lại sau giây lát.',
    );
  }

  private normalizeResponse(
    raw: Partial<GameTurnResponse>,
    fallbackAct: 1 | 2 | 3,
  ): GameTurnResponse {
    const mood: MoodType = VALID_MOODS.includes(raw.mood as MoodType)
      ? (raw.mood as MoodType)
      : 'MYSTERY';
    const endingType: EndingType = VALID_ENDINGS.includes(
      raw.endingType as EndingType,
    )
      ? (raw.endingType as EndingType)
      : 'NONE';
    const currentAct: 1 | 2 | 3 =
      raw.currentAct === 1 || raw.currentAct === 2 || raw.currentAct === 3
        ? raw.currentAct
        : fallbackAct;

    const choices: GameChoice[] = Array.isArray(raw.choices)
      ? raw.choices
          .filter((c) => c && typeof c.text === 'string' && c.text.trim())
          .slice(0, 4)
          .map((c, idx) => ({
            id: ['A', 'B', 'C', 'D'][idx] || c.id || String(idx + 1),
            text: c.text.trim(),
            riskLevel:
              c.riskLevel === 'LOW' ||
              c.riskLevel === 'MEDIUM' ||
              c.riskLevel === 'HIGH'
                ? c.riskLevel
                : 'MEDIUM',
            requiredItem: c.requiredItem ?? null,
            isSecret: Boolean(c.isSecret),
          }))
      : [];

    if (endingType === 'NONE' && choices.length === 0) {
      choices.push(
        {
          id: 'A',
          text: 'Quan sát kỹ xung quanh để tìm manh mối mới',
          riskLevel: 'LOW',
          requiredItem: null,
        },
        {
          id: 'B',
          text: 'Tiến sâu hơn vào khu vực nguy hiểm phía trước',
          riskLevel: 'MEDIUM',
          requiredItem: null,
        },
        {
          id: 'C',
          text: 'Hành động táo bạo để phá vỡ thế bế tắc',
          riskLevel: 'HIGH',
          requiredItem: null,
        },
      );
    }

    return {
      narrative:
        typeof raw.narrative === 'string' && raw.narrative.trim()
          ? raw.narrative.trim()
          : 'Không gian đột nhiên tĩnh lặng đến rợn người. Bạn hít sâu, chuẩn bị cho bước đi tiếp theo.',
      npcDialogue:
        typeof raw.npcDialogue === 'string' && raw.npcDialogue.trim()
          ? raw.npcDialogue.trim().replace(/^["«“]|["»”]$/g, '')
          : null,
      imagePrompt:
        typeof raw.imagePrompt === 'string' && raw.imagePrompt.trim()
          ? raw.imagePrompt.trim()
          : 'dramatic dark atmospheric scene, moody cinematic lighting, mysterious corridor',
      location:
        typeof raw.location === 'string' && raw.location.trim()
          ? raw.location.trim()
          : 'Khu vực chưa xác định',
      currentAct,
      mood,
      npcPresent:
        raw.npcPresent &&
        typeof raw.npcPresent.name === 'string' &&
        raw.npcPresent.name.trim()
          ? {
              name: raw.npcPresent.name.trim(),
              role: raw.npcPresent.role?.trim() || 'Nhân vật bí ẩn',
              attitude:
                raw.npcPresent.attitude === 'FRIENDLY' ||
                raw.npcPresent.attitude === 'HOSTILE'
                  ? raw.npcPresent.attitude
                  : 'NEUTRAL',
            }
          : null,
      hpChange: clamp(Math.round(Number(raw.hpChange) || 0), -30, 20),
      sanityChange: clamp(Math.round(Number(raw.sanityChange) || 0), -25, 15),
      statReason:
        typeof raw.statReason === 'string' ? raw.statReason.trim() : '',
      itemsAdded: Array.isArray(raw.itemsAdded)
        ? raw.itemsAdded.filter((i) => typeof i === 'string' && i.trim())
        : [],
      itemsRemoved: Array.isArray(raw.itemsRemoved)
        ? raw.itemsRemoved.filter((i) => typeof i === 'string' && i.trim())
        : [],
      newClue:
        typeof raw.newClue === 'string' && raw.newClue.trim()
          ? raw.newClue.trim()
          : null,
      choices,
      endingType,
    };
  }

  private buildDemoOpeningTurn(input: OpeningTurnInput): GameTurnResponse {
    const isScifi = input.world === 'SCIFI';
    return isScifi
      ? {
          narrative: `Mưa neon đổ xuống hẻm Khu 7, Neo-Saigon 2099. ${input.playerName} siết chặt [${input.inventory[0]}] khi tiếng còi truy quét của Cảnh sát Cơ giới Aegis rít lên ngay đầu phố. Con chip trong túi áo bạn chợt phát xung tín hiệu dẫn tới "Lõi Ký Ức".`,
          npcDialogue:
            'Đừng đứng ngây ra đó! Drone quét tới trong 10 giây nữa — muốn sống thì theo tôi xuống GhostNet.',
          imagePrompt:
            'rainy cyberpunk alleyway in Neo-Saigon 2099, glowing neon reflections on wet asphalt, hovering police drone with red spotlight, hooded informant in shadows',
          location: 'Hẻm Neon Khu 7 - Tầng Hạ Lưu',
          currentAct: 1,
          mood: 'TENSE',
          npcPresent: {
            name: 'Kira-09',
            role: 'Người đưa tin GhostNet',
            attitude: 'NEUTRAL',
          },
          hpChange: 0,
          sanityChange: 0,
          statReason: '',
          itemsAdded: [],
          itemsRemoved: [],
          newClue: 'Tín hiệu mã khóa đầu tiên hướng về Trạm Chuyển Tiếp Ngầm.',
          choices: [
            {
              id: 'A',
              text: 'Tiếp cận Kira-09 và hỏi đường xuống mạng lưới ngầm',
              riskLevel: 'LOW',
              requiredItem: null,
            },
            {
              id: 'B',
              text: `Dùng ${input.inventory[0]} để phá sóng drone trinh sát`,
              riskLevel: 'MEDIUM',
              requiredItem: input.inventory[0],
            },
            {
              id: 'C',
              text: 'Chạy cắt ngang quảng trường để đánh lạc hướng Enforcers',
              riskLevel: 'HIGH',
              requiredItem: null,
            },
          ],
          endingType: 'NONE',
        }
      : {
          narrative: `Đồng hồ vừa điểm 00:00, tiếng chuông sắt Học viện Nhật Thực ngân vang lạnh gáy. ${input.playerName} cầm [${input.inventory[0]}] bước ra hành lang Cánh Tây — cầu thang tầng 4 chìm trong sương xám, dưới chân là quyển nhật ký mực đỏ.`,
          npcDialogue:
            'Cậu vẫn còn nhớ tên mình chứ? Nếu đồng hồ điểm lần hai, hành lang này sẽ nuốt chửng cả hai ta.',
          imagePrompt:
            'eerie gothic boarding school hallway at midnight, flickering vintage lamps, thick grey mist swallowing the fourth floor staircase, old leather diary on floor',
          location: 'Hành Lang Cánh Tây - 00:00',
          currentAct: 1,
          mood: 'MYSTERY',
          npcPresent: {
            name: 'Hạ Vy',
            role: 'Học sinh trực đêm bí ẩn',
            attitude: 'NEUTRAL',
          },
          hpChange: 0,
          sanityChange: 0,
          statReason: '',
          itemsAdded: [],
          itemsRemoved: [],
          newClue: 'Trang nhật ký 2016 nhắc đến "Lễ điểm danh lúc Nhật thực".',
          choices: [
            {
              id: 'A',
              text: 'Nhặt cuốn nhật ký lên và đọc nhanh trang chữ đỏ',
              riskLevel: 'LOW',
              requiredItem: null,
            },
            {
              id: 'B',
              text: `Dùng ${input.inventory[0]} soi đường tiến vào sương mù tầng 4`,
              riskLevel: 'MEDIUM',
              requiredItem: input.inventory[0],
            },
            {
              id: 'C',
              text: 'Chạy thẳng về Tháp Đồng Hồ tìm nguồn phát tiếng chuông',
              riskLevel: 'HIGH',
              requiredItem: null,
            },
          ],
          endingType: 'NONE',
        };
  }

  private buildDemoNextTurn(input: NextTurnInput): GameTurnResponse {
    const failed =
      input.diceResult &&
      (input.diceResult.outcome === 'FAIL' ||
        input.diceResult.outcome === 'CRITICAL_FAIL');
    const critSuccess = input.diceResult?.outcome === 'CRITICAL_SUCCESS';
    const hpChange =
      input.diceResult?.outcome === 'CRITICAL_FAIL'
        ? -20
        : failed
          ? -10
          : critSuccess
            ? 5
            : 0;
    const sanityChange = failed ? -8 : critSuccess ? 5 : -2;

    return {
      narrative: `Bạn quyết định: "${input.actionText}". ${
        input.randomEvent ? `Đúng lúc đó, biến cố ập tới: ${input.randomEvent} ` : ''
      }${
        failed
          ? 'Tính toán chệch nhịp — một áp lực vô hình ép bạn lùi lại trong gang tấc.'
          : 'Bạn xoay chuyển tình thế gọn gàng, mở ra lối đi mới giữa màn sương bí ẩn.'
      }\n\n[Chế độ DEMO_MODE — thêm GEMINI_API_KEY vào backend/.env để kích hoạt AI thật.]`,
      imagePrompt:
        input.world === 'SCIFI'
          ? 'cyberpunk underground server room with glowing cyan holograms, dramatic shadows, futuristic corridor'
          : 'mysterious ancient school library at night, moonlight through tall gothic windows, floating dust particles',
      location:
        input.world === 'SCIFI'
          ? `Trạm Ngầm GhostNet - Tầng ${input.expectedAct}`
          : `Thư Viện Cổ - Hồi ${input.expectedAct}`,
      currentAct: input.expectedAct,
      mood: failed ? 'DANGER' : critSuccess ? 'VICTORY' : 'MYSTERY',
      npcPresent: null,
      hpChange,
      sanityChange,
      statReason: failed
        ? 'Bị thương nhẹ và căng thẳng do thất bại'
        : critSuccess
          ? 'Phấn chấn tinh thần nhờ pha xử lý xuất sắc'
          : '',
      itemsAdded: critSuccess ? ['Bộ sơ cứu'] : [],
      itemsRemoved: [],
      newClue:
        input.turn % 2 === 0
          ? `Manh mối Lượt ${input.turn}: Dấu vết dẫn thẳng tới bí mật cuối cùng.`
          : null,
      choices: [
        {
          id: 'A',
          text: 'Thận trọng phân tích dấu vết vừa tìm thấy',
          riskLevel: 'LOW',
          requiredItem: null,
        },
        {
          id: 'B',
          text: 'Mạo hiểm đột nhập khu vực bị niêm phong',
          riskLevel: 'MEDIUM',
          requiredItem: null,
        },
        {
          id: 'C',
          text: 'Đánh cược tất cả để kích hoạt cơ chế trung tâm',
          riskLevel: 'HIGH',
          requiredItem: null,
        },
      ],
      endingType: input.turn >= 14 ? 'TRUE' : 'NONE',
    };
  }
}
