# 🌌 CHRONO: Echoes of Fate — AI Text-Adventure RPG

**CHRONO: Echoes of Fate** là một web game nhập vai cốt truyện động (AI Text-Adventure) kết hợp hình ảnh minh họa sinh tự động theo từng cảnh, hệ thống tung xúc xắc D20 và cơ chế biến cố ngẫu nhiên.

> *(Chèn ảnh GIF demo 10 giây cảnh tung xúc xắc D20 và chuyển cảnh tại đây)*

---

## ✨ Tính năng Nổi bật
- **Cốt truyện động 3 Hồi chặt chẽ:** Hỗ trợ 2 thế giới độc lập (**Neo-Saigon 2099** & **Học Viện Nhật Thực**) với 4 kết cục (True, Dark, Secret, Bad Ending).
- **Hệ thống Ngẫu nhiên 3 Lớp:**
  - Gieo xúc xắc định mệnh (Random Class, Perk, Flaw) khi tạo nhân vật.
  - Cơ chế **Tung xúc xắc D20** phía Backend quyết định độ thành công/thất bại của hành động rủi ro.
  - Bộ bài **Biến cố Ngẫu nhiên** kích hoạt bất ngờ giúp mỗi lần chơi đều mới mẻ.
- **Hình ảnh Minh họa Động:** Tự động sinh ảnh 16:9 khớp với từng phân cảnh cốt truyện, đi kèm hiệu ứng chuyển cảnh mượt mà.
- **Quản lý Trạng thái RPG:** Thanh Máu (HP), Tinh thần (Sanity), Túi đồ (Inventory), Sổ Manh Mối (Clues) và Nhật ký hành trình.
- **Lưu & Chơi tiếp:** Lưu tiến độ tự động vào Database, hỗ trợ quản lý nhiều bản Save.
- **Tự do Hành động:** Chọn từ các thẻ gợi ý hoặc tự nhập bất kỳ hành động nào (Custom Action).

---

## 🛠️ Tech Stack
- **Frontend:** React 19, TypeScript, Vite, TailwindCSS, Framer Motion, Zustand, Lucide React, Web Audio API.
- **Backend:** NestJS, TypeScript, Prisma ORM, SQLite (dễ dàng chuyển sang MySQL/PostgreSQL).
- **AI Engine:** Google Gemini API (`@google/genai`) với **Structured Outputs (JSON Schema)**.

---

## 🧠 Điểm nhấn Kỹ thuật (Engineering Highlights)
1. **Structured Outputs (JSON Schema):** Ép LLM luôn trả về dữ liệu JSON chuẩn xác để cập nhật đồng bộ UI (HP, Sanity, Inventory, Choices, Mood) mà không gặp lỗi parse text.
2. **Backend Proxy & Security:** Toàn bộ lời gọi Gemini API và logic tung xúc xắc D20 được xử lý tại NestJS Backend nhằm bảo mật API Key và chống gian lận trạng thái.
3. **Context Window Management:** Tối ưu hóa lịch sử hội thoại gửi lên AI để giữ mạch cốt truyện nhất quán qua 14+ lượt chơi mà vẫn tiết kiệm token.

---

## 🚀 Hướng dẫn Cài đặt & Chạy Local

### 1. Clone dự án
```bash
git clone https://github.com/manhnguyen270724-sudo/chrono-echoes-of-fate.git
cd chrono-echoes-of-fate
```

### 2. Cấu hình & Chạy Backend
```bash
cd backend
npm install
cp .env.example .env
# Mở file .env và điền GEMINI_API_KEY của bạn

npx prisma migrate dev --name init
npm run start:dev
```

### 3. Cấu hình & Chạy Frontend
```bash
cd ../frontend
npm install
npm run dev
```

Mở trình duyệt tại `http://localhost:5173` và bắt đầu hành trình!