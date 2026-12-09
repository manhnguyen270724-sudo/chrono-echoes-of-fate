# CHRONO: Echoes of Fate — Đặc tả Kỹ thuật & Master Prompt

## 1. Tổng quan Dự án
**CHRONO: Echoes of Fate** là web game **AI Text-Adventure RPG** có hình ảnh minh họa động, giao diện phong cách Visual Novel / Dark RPG hiện đại, cốt truyện 3 hồi chặt chẽ và hệ thống ngẫu nhiên sâu (Random Character, Xúc xắc D20, Bộ bài Biến cố).

- **Ngôn ngữ hiển thị trong game:** Tiếng Việt giàu hình ảnh, kịch tính.
- **Mục tiêu Portfolio:** Chứng minh năng lực Full-Stack (React + NestJS + Prisma), tích hợp LLM nâng cao (Structured Outputs JSON, quản lý ngữ cảnh), thiết kế hệ thống game và UI/UX mượt mà.

---

## 2. Tech Stack & Kiến trúc (Monorepo)
```text
chrono-echoes-of-fate/
├── backend/                 # NestJS + TypeScript + Prisma (SQLite) + @google/genai
│   ├── prisma/
│   └── src/
│       └── game/
│           ├── data/        # worlds.data.ts, random-events.data.ts
│           ├── dto/
│           ├── dice.service.ts
│           ├── gemini.service.ts
│           ├── game.service.ts
│           └── game.controller.ts
├── frontend/                # React 19 + Vite + TypeScript + TailwindCSS + Framer Motion + Zustand
│   └── src/
│       ├── components/      # StoryBanner, DiceRoller, StatusSidebar, ChoiceCards, AudioToggle
│       ├── pages/           # StartScreen, GameScreen, EndingScreen
│       ├── store/           # useGameStore.ts
│       └── utils/           # soundEffects.ts (Web Audio API)
├── PROJECT_SPEC.md
├── WORLD_BIBLE.md
└── README.md
```

---

## 3. Cơ chế Game & API Endpoints

### Endpoints chính (Backend)
- `GET /api/game/roll-character?world=SCIFI|SCHOOL`: Random ngẫu nhiên Xuất thân (Class), Nội tại (Perk) và Điểm yếu (Flaw).
- `POST /api/game/start`: Tạo phiên chơi mới (`hp: 100`, `sanity: 100`, `turn: 1`, `currentAct: 1`), gọi Gemini tạo cảnh mở đầu, lưu DB và trả về `sessionId`.
- `POST /api/game/action`:
  1. Nhận `sessionId`, `actionText`, và `riskLevel` (`LOW` | `MEDIUM` | `HIGH` | `CUSTOM`).
  2. Nếu `riskLevel` là `MEDIUM`, `HIGH`, hoặc `CUSTOM`: `DiceService` tự tung xúc xắc D20 (`1-20`).
  3. Có **35% xác suất** rút 1 biến cố ngẫu nhiên chưa dùng từ `random-events.data.ts`.
  4. Gửi trạng thái hiện tại + 5 lượt gần nhất + kết quả D20 + biến cố (nếu có) cho `GeminiService`.
  5. Cập nhật `HP`, `Sanity`, `Inventory`, `Clues`, lưu lượt mới vào DB và trả về Frontend.
- `GET /api/game/:sessionId`: Lấy lại toàn bộ trạng thái và lịch sử của phiên chơi.
- `GET /api/game/saves`: Lấy danh sách các bản lưu gần đây.

### Cơ chế Xúc xắc D20 (`DiceService`)
- `1`: **CRITICAL FAIL** (Thất bại thảm hại, mất nhiều HP/Sanity hoặc mất đồ).
- `2 – 9`: **FAIL** (Thất bại, gặp bất lợi).
- `10 – 17`: **SUCCESS** (Thành công, nhận thưởng/manh mối).
- `18 – 20`: **CRITICAL SUCCESS** (Thành công xuất sắc, mở lối đi bí mật hoặc nhận vật phẩm hiếm).

---

## 4. Định dạng JSON Bắt buộc từ Gemini API (Structured Output)
Sử dụng `responseMimeType: "application/json"` và `responseSchema` của `@google/genai` để ép AI luôn trả về đúng cấu trúc sau:

```ts
export interface GameTurnResponse {
  narrative: string;            // Đoạn dẫn chuyện cuốn hút (120 - 200 từ), chia đoạn rõ ràng.
  imagePrompt: string;          // Prompt tiếng Anh (20-35 từ) mô tả cảnh hiện tại, không chứa chữ (no text).
  location: string;             // Địa điểm hiện tại.
  currentAct: 1 | 2 | 3;        // Tiến độ hồi hiện tại (Lượt 1-4: Act 1, 5-9: Act 2, 10-14: Act 3).
  mood: 'CALM' | 'TENSE' | 'DANGER' | 'MYSTERY' | 'VICTORY';
  npcPresent?: {
    name: string;
    role: string;
    attitude: 'FRIENDLY' | 'NEUTRAL' | 'HOSTILE';
  } | null;
  hpChange: number;             // Thay đổi Máu (-30 đến +20)
  sanityChange: number;         // Thay đổi Tinh thần (-25 đến +15)
  statReason?: string;          // Lý do ngắn gọn thay đổi chỉ số.
  itemsAdded: string[];         // Vật phẩm mới nhặt được.
  itemsRemoved: string[];       // Vật phẩm đã dùng hoặc bị mất.
  newClue?: string | null;      // Manh mối cốt truyện mới (nếu có).
  choices: {
    id: string;                 // "A", "B", "C", "D"
    text: string;               // Nội dung lựa chọn ngắn gọn.
    riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
    requiredItem?: string | null;
  }[];
  endingType?: 'NONE' | 'TRUE' | 'DARK' | 'SECRET' | 'BAD';
}
```

### Quy tắc tạo ảnh động (Frontend)
Nối hậu tố phong cách cố định vào `imagePrompt` để giữ đồng nhất mỹ thuật:
`const styleSuffix = ", anime visual novel style, cinematic lighting, highly detailed, 4k, no text";`
URL ảnh: `https://image.pollinations.ai/prompt/${encodeURIComponent(imagePrompt + styleSuffix)}?width=1024&height=576&nologo=true&seed=${sessionId.length + turn}`
*(Luôn kèm loading shimmer và ảnh nền gradient fallback theo `mood` nếu tải ảnh chậm).*

---

## 5. Yêu cầu Giao diện (UI/UX)
- **Phong cách:** Dark Mode sâu (`#09090b`), Glassmorphism (`backdrop-blur-md bg-zinc-900/70 border-white/10`), ánh sáng viền tự đổi màu theo `mood`.
- **Màn hình Start:** Chọn thế giới (2 thẻ lớn có ảnh nền), nhập tên, nút **"Gieo xúc xắc định mệnh"** (random Class/Perk/Flaw), danh sách Save cũ.
- **Màn hình Chơi game:**
  - **Banner Ảnh 16:9:** Hiệu ứng crossfade + zoom chậm (Ken Burns), góc trái hiện `Hồi X • Địa điểm`, góc phải hiện `NPC`.
  - **Sidebar Trạng thái:** Thanh **HP** (đỏ) & **Sanity** (tím) có animation trượt, các tab: **Túi đồ**, **Sổ Manh Mối**, **Nhật ký**.
  - **Khung Truyện & Hành động:** Hiệu ứng gõ chữ (bấm để hiện nhanh), Animation tung xúc xắc D20 (0.8s) trước khi hiện kết quả, 3–4 thẻ lựa chọn (viền màu theo độ rủi ro) + ô **Tự nhập hành động (Custom Action)**.
  - **Âm thanh:** Nút bật/tắt SFX bằng Web Audio API (tiếng click, tung xúc xắc, cảnh báo mất máu).

---

## 6. Kế hoạch Thực hiện (Từng bước cho AI IDE)
1. **Bước 1:** Khởi tạo `/backend` (NestJS + Prisma SQLite) và `/frontend` (React Vite + TailwindCSS + Framer Motion + Zustand). Tạo `.env.example` chứa `GEMINI_API_KEY`.
2. **Bước 2:** Đọc `WORLD_BIBLE.md` để viết `worlds.data.ts`, `random-events.data.ts`, `DiceService`, Prisma Schema (`GameSession`, `GameTurn`) và `GeminiService` (Structured Output JSON).
3. **Bước 3:** Xây dựng các API endpoints (`/roll-character`, `/start`, `/action`, `/:sessionId`, `/saves`).
4. **Bước 4:** Xây dựng toàn bộ UI Frontend (StartScreen, GameScreen, EndingScreen, Banner ảnh động, DiceRoller, Web Audio SFX).
5. **Bước 5:** Kiểm tra luồng lỗi (loading state, fallback ảnh, retry API) và hoàn thiện hướng dẫn chạy.