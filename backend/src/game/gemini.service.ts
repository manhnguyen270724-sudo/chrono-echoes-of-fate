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
        'Đoạn dẫn chuyện tiếng Việt giàu hình ảnh, kịch tính (120-200 từ), chia đoạn rõ ràng bằng xuống dòng.',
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
      description: 'Lý do ngắn gọn thay đổi HP/Sanity (hoặc chuỗi rỗng nếu không đổi).',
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
        },
        required: ['id', 'text', 'riskLevel'],
      },
      description: '3 đến 4 lựa chọn hành động tiếp theo cho người chơi.',
    },
    endingType: {
      type: 'string',
      enum: ['NONE', 'TRUE', 'DARK', 'SECRET', 'BAD'],
      description: 'Loại kết cục nếu câu chuyện đã kết thúc, ngược lại là NONE.',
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
  private readonly modelName: string;
  private readonly demoMode: boolean;

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>('GEMINI_API_KEY')?.trim();
    this.modelName =
      this.configService.get<string>('GEMINI_MODEL')?.trim() ||
      'gemini-4-hydrogen';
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

Hãy viết phân cảnh mở đầu thật ấn tượng, giàu không khí điện ảnh, giới thiệu tình huống nguy cấp/bí ẩn đầu tiên của Hồi 1, lồng ghép khéo léo Xuất thân và Vật phẩm khởi đầu của nhân vật.
Đặt hpChange = 0, sanityChange = 0, endingType = "NONE", currentAct = 1, và đưa ra 3-4 lựa chọn đa dạng mức rủi ro (LOW, MEDIUM, HIGH).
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

    const systemInstruction = this.buildSystemPrompt(input.world);

    const historyText = input.recentTurns
      .map((t) => {
        const actionPart = t.actionText
          ? `Hành động: "${t.actionText}"${t.diceRoll ? ` [D20: ${t.diceRoll} - ${t.diceOutcome}]` : ''}`
          : 'Cảnh mở đầu';
        const eventPart = t.randomEvent ? ` | Biến cố: ${t.randomEvent}` : '';
        return `- Lượt ${t.turnNumber} (${t.location}) | ${actionPart}${eventPart}\n  Diễn biến: ${t.narrative.slice(0, 260)}...`;
      })
      .join('\n');

    const diceBlock = input.diceResult
      ? `KẾT QUẢ XÚC XẮC D20: ${input.diceResult.roll}/20 (${input.diceResult.outcome} - ${input.diceResult.label}).
BẮT BUỘC phản ánh đúng kết quả xúc xắc này trong cốt truyện và chỉ số:
- CRITICAL_FAIL (1): Thất bại thảm hại, tổn thất nặng HP (-18 đến -30) hoặc Sanity (-15 đến -25), hoặc mất vật phẩm.
- FAIL (2-9): Thất bại, gặp bất lợi rõ rệt (-5 đến -15 HP/Sanity).
- SUCCESS (10-17): Thành công gọn gàng, tiến triển tốt, có thể nhận manh mối/vật phẩm.
- CRITICAL_SUCCESS (18-20): Thành công xuất sắc, khám phá bí mật/lối đi hiếm, hồi nhẹ tinh thần hoặc nhận vật phẩm giá trị.`
      : 'Hành động rủi ro thấp (LOW) — không cần tung xúc xắc, xử lý tự nhiên theo logic cốt truyện.';

    const eventBlock = input.randomEvent
      ? `BIẾN CỐ NGẪU NHIÊN KÍCH HOẠT TRONG LƯỢT NÀY: "${input.randomEvent}"
BẮT BUỘC lồng ghép biến cố này một cách kịch tính vào đoạn dẫn chuyện!`
      : 'Không có biến cố ngẫu nhiên trong lượt này.';

    const endingGuidance =
      input.turn >= 12
        ? `CHÚ Ý TIẾN ĐỘ: Đang ở Lượt ${input.turn} (Hồi 3 - Cao trào). Nếu hành động này giải quyết nút thắt cuối cùng (hoặc khi HP/Sanity cạn kiệt), hãy chốt hạ bằng một trong 4 kết cục (TRUE, DARK, SECRET, BAD) khớp với số manh mối (${input.clues.length}) và quyết định của người chơi.`
        : `Đang ở Lượt ${input.turn} (Hồi ${input.expectedAct}). Chỉ trả về endingType = "BAD" nếu HP hoặc Sanity rơi về 0; ngoài ra giữ endingType = "NONE".`;

    const userPrompt = `
TRẠNG THÁI NHÂN VẬT HIỆN TẠI:
- Tên: ${input.playerName} | Class: ${input.characterClass}
- Perk: ${input.perk} | Flaw: ${input.flaw}
- HP: ${input.hp}/100 | Sanity: ${input.sanity}/100
- Lượt hiện tại: ${input.turn} | Hồi mục tiêu: Hồi ${input.expectedAct}
- Địa điểm trước đó: ${input.location}
- Túi đồ: ${input.inventory.length > 0 ? input.inventory.join(', ') : 'Trống'}
- Manh mối đã thu thập (${input.clues.length}): ${input.clues.length > 0 ? input.clues.join(' ; ') : 'Chưa có'}

LỊCH SỬ GẦN NHẤT:
${historyText}

HÀNH ĐỘNG CỦA NGƯỜI CHƠI Ở LƯỢT ${input.turn}:
- Hành động: "${input.actionText}" (Mức rủi ro: ${input.riskLevel})
- ${diceBlock}
- ${eventBlock}
- ${endingGuidance}

Hãy viết tiếp diễn biến lượt ${input.turn} bằng tiếng Việt cuốn hút (120-200 từ), cập nhật trạng thái hợp lý và trả về đúng JSON Schema quy định.
`.trim();

    return this.callGeminiWithRetry(
      systemInstruction,
      userPrompt,
      input.expectedAct,
    );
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
Bạn là AI Game Master (Người dẫn chuyện) cho web game nhập vai **CHRONO: Echoes of Fate**.
Thế giới hiện tại: **${config.title}** (${config.subtitle} — ${config.genre}).

BỐI CẢNH:
${config.summary}

CẤU TRÚC 3 HỒI CHẶT CHẼ:
${actsText}

4 KẾT CỤC (ENDINGS):
${endingsText}

QUY TẮC BẮT BUỘC:
1. Viết bằng **tiếng Việt giàu hình ảnh, điện ảnh, kịch tính** (120–200 từ), chia 2–3 đoạn rõ ràng. Xưng hô "bạn" với người chơi.
2. \`imagePrompt\` PHẢI bằng **tiếng Anh** (20–35 từ), mô tả rõ ánh sáng, góc máy, bối cảnh, nhân vật/vật thể chính, TUYỆT ĐỐI không chứa chữ viết (no text).
3. Tôn trọng tuyệt đối Xuất thân (Class), Nội tại (Perk), Điểm yếu (Flaw), Túi đồ và Kết quả xúc xắc D20 do hệ thống gửi lên.
4. Nếu người chơi có vật phẩm phù hợp, đôi khi tạo lựa chọn có \`requiredItem\` trùng khớp tên vật phẩm đó.
5. Cung cấp 3–4 lựa chọn hành động (\`A\`, \`B\`, \`C\`, tùy chọn \`D\`) ngắn gọn, rõ ràng, có sự đánh đổi rủi ro (LOW / MEDIUM / HIGH).
6. Luôn trả về duy nhất một đối tượng JSON hợp lệ khớp 100% với schema.
`.trim();
  }

  private async callGeminiWithRetry(
    systemInstruction: string,
    userPrompt: string,
    fallbackAct: 1 | 2 | 3,
    maxRetries = 2,
  ): Promise<GameTurnResponse> {
    let lastError: unknown;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const interaction = await this.client!.interactions.create({
          model: this.modelName,
          system_instruction: systemInstruction,
          input: userPrompt,
          response_format: GAME_TURN_JSON_SCHEMA,
          response_mime_type: 'application/json',
          store: false,
          generation_config: {
            temperature: 0.85,
          },
        });

        const rawText = interaction.output_text?.trim();
        if (!rawText) {
          throw new Error('Gemini trả về phản hồi rỗng.');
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
          `Gemini API attempt ${attempt + 1}/${maxRetries + 1} failed: ${
            err instanceof Error ? err.message : String(err)
          }`,
        );
        if (attempt < maxRetries) {
          await new Promise((resolve) =>
            setTimeout(resolve, 700 * (attempt + 1)),
          );
        }
      }
    }

    this.logger.error('Gemini API failed after retries', lastError);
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
          : 'Không gian xung quanh đột nhiên tĩnh lặng đến rợn người. Bạn hít sâu, chuẩn bị cho bước đi tiếp theo.',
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
          narrative: `Mưa axit lất phất rơi xuống những tấm biển hologram vỡ nát ở Khu 7, Neo-Saigon 2099. ${input.playerName} siết chặt [${input.inventory[0]}] trong tay khi tiếng còi truy quét của Cảnh sát Cơ giới Aegis vang lên từ phía đầu hẻm.\n\nCon chip mã hóa nóng rực trong túi áo bạn vừa phát ra một xung tín hiệu ngắn — tọa độ đầu tiên dẫn tới "Lõi Ký Ức". Một bóng người mặc áo khoác dài đang đứng dưới mái hiên tối, ra hiệu cho bạn lại gần trước khi ánh đèn quét của drone chạm tới.`,
          imagePrompt:
            'rainy cyberpunk alleyway in Neo-Saigon 2099, glowing neon reflections on wet asphalt, distant hovering police drone with red spotlight, mysterious hooded figure in shadows',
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
              text: 'Tiếp cận Kira-09 và hỏi về đường xuống mạng lưới ngầm',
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
          narrative: `Đồng hồ treo tường vừa điểm đúng 00:00. Tiếng chuông sắt cổ kính của Học viện Nhật Thực ngân vang một nhịp dài lạnh gáy, dù tháp đồng hồ đã ngừng hoạt động suốt mười năm nay.\n\n${input.playerName} bước ra hành lang Cánh Tây với [${input.inventory[0]}] trong tay. Cầu thang dẫn lên tầng 4 trước mắt bạn bỗng chìm vào một màn sương xám đặc quánh, và trên sàn gỗ có một cuốn nhật ký bìa da cũ mở sẵn ở trang viết vội bằng mực đỏ.`,
          imagePrompt:
            'eerie gothic boarding school hallway at midnight, flickering warm vintage lamps, thick grey mist swallowing the fourth floor staircase, old leather diary on wooden floor',
          location: 'Hành Lang Cánh Tây - 00:00',
          currentAct: 1,
          mood: 'MYSTERY',
          npcPresent: null,
          hpChange: 0,
          sanityChange: 0,
          statReason: '',
          itemsAdded: [],
          itemsRemoved: [],
          newClue: 'Trang nhật ký năm 2016 nhắc đến "Lễ điểm danh lúc Nhật thực".',
          choices: [
            {
              id: 'A',
              text: 'Nhặt cuốn nhật ký lên và đọc kỹ từng dòng chữ đỏ',
              riskLevel: 'LOW',
              requiredItem: null,
            },
            {
              id: 'B',
              text: `Dùng ${input.inventory[0]} soi đường tiến vào màn sương tầng 4`,
              riskLevel: 'MEDIUM',
              requiredItem: input.inventory[0],
            },
            {
              id: 'C',
              text: 'Chạy thẳng về phía Tháp Đồng Hồ tìm nguồn phát tiếng chuông',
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
        input.randomEvent
          ? `Đúng khoảnh khắc đó, một biến cố bất ngờ ập tới: ${input.randomEvent} `
          : ''
      }${
        failed
          ? 'Mọi thứ không diễn ra như tính toán — một áp lực vô hình ép bạn lùi lại trong gang tấc, để lại cảm giác rùng mình dọc sống lưng.'
          : 'Với sự bình tĩnh đáng kinh ngạc, bạn xoay chuyển tình thế và mở ra một hướng đi mới đầy hứa hẹn giữa màn sương bí ẩn.'
      }\n\n[Chế độ DEMO_MODE — thêm GEMINI_API_KEY vào backend/.env để kích hoạt AI Game Master thật.]`,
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
        ? 'Bị thương nhẹ và căng thẳng tinh thần do thất bại'
        : critSuccess
          ? 'Phấn chấn tinh thần nhờ pha xử lý xuất sắc'
          : '',
      itemsAdded: critSuccess ? [`Mảnh Dữ Liệu #${input.turn}`] : [],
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
