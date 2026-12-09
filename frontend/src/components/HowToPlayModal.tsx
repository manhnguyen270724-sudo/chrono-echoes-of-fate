import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BookOpen,
  X,
  Dices,
  Trophy,
  Compass,
  Heart,
  Brain,
  Flame,
  Zap,
  RotateCcw,
  Timer,
  KeyRound,
  Skull,
  Eye,
} from 'lucide-react';
import { sfx } from '../utils/soundEffects';

interface HowToPlayModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type GuideTab = 'basics' | 'mechanics' | 'endings';

export function HowToPlayModal({ isOpen, onClose }: HowToPlayModalProps) {
  const [tab, setTab] = useState<GuideTab>('basics');

  const switchTab = (next: GuideTab) => {
    sfx.playClick();
    setTab(next);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 py-6 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-violet-400/35 bg-zinc-950 shadow-2xl shadow-violet-950/50"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-violet-400/35 bg-violet-500/15 text-violet-300">
                  <BookOpen className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="font-display text-base font-bold text-white">
                    LUẬT CHƠI & HƯỚNG DẪN
                  </h2>
                  <p className="text-[11px] text-zinc-400">
                    CHRONO: Echoes of Fate — Nắm rõ quy tắc trong 15 giây
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Tabs */}
            <div className="grid grid-cols-3 gap-1.5 border-b border-white/10 bg-zinc-900/60 p-2">
              <button
                type="button"
                onClick={() => switchTab('basics')}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
                  tab === 'basics'
                    ? 'bg-violet-600 text-white shadow'
                    : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-200'
                }`}
              >
                <Compass className="h-3.5 w-3.5" />
                <span>Cách chơi</span>
              </button>
              <button
                type="button"
                onClick={() => switchTab('mechanics')}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
                  tab === 'mechanics'
                    ? 'bg-violet-600 text-white shadow'
                    : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-200'
                }`}
              >
                <Dices className="h-3.5 w-3.5" />
                <span>D20 & QTE</span>
              </button>
              <button
                type="button"
                onClick={() => switchTab('endings')}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
                  tab === 'endings'
                    ? 'bg-violet-600 text-white shadow'
                    : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-200'
                }`}
              >
                <Trophy className="h-3.5 w-3.5" />
                <span>Thắng & Thua</span>
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 space-y-4 overflow-y-auto p-5 text-sm leading-relaxed text-zinc-300">
              {tab === 'basics' && (
                <>
                  <div className="rounded-xl border border-white/10 bg-zinc-900/60 p-4">
                    <h3 className="font-mono-rpg text-xs font-bold uppercase tracking-wider text-violet-300">
                      1. Nhịp chơi 3 Hồi (14 Lượt)
                    </h3>
                    <ul className="mt-2 space-y-1.5 text-xs text-zinc-300">
                      <li>
                        • <strong className="text-white">Hồi 1 (Lượt 1–4):</strong>{' '}
                        Làm quen bối cảnh, sống sót qua cao trào mở màn ở Lượt 4.
                      </li>
                      <li>
                        • <strong className="text-white">Hồi 2 (Lượt 5–9):</strong>{' '}
                        Thu thập Manh mối, săn Chìa khóa Bí mật và đối mặt cú{' '}
                        <em>Plot Twist</em> ở Lượt 9.
                      </li>
                      <li>
                        • <strong className="text-white">Hồi 3 (Lượt 10–14):</strong>{' '}
                        Đột kích màn cuối và định đoạt 1 trong 4 kết cục.
                      </li>
                    </ul>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    <div className="rounded-xl border border-rose-500/25 bg-rose-950/20 p-3">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-rose-300">
                        <Heart className="h-3.5 w-3.5" />
                        Máu (HP)
                      </div>
                      <p className="mt-1 text-[11px] text-zinc-300">
                        Về <strong>0</strong> sẽ thua ngay. Dùng vật phẩm y tế
                        trong Sidebar để hồi máu.
                      </p>
                    </div>
                    <div className="rounded-xl border border-violet-500/25 bg-violet-950/20 p-3">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-violet-300">
                        <Brain className="h-3.5 w-3.5" />
                        Tinh thần (Sanity)
                      </div>
                      <p className="mt-1 text-[11px] text-zinc-300">
                        Dưới <strong>35</strong> sẽ bị hoảng loạn (
                        <strong>-2 D20</strong>). Về <strong>0</strong> là thua
                        ngay.
                      </p>
                    </div>
                    <div className="rounded-xl border border-amber-500/25 bg-amber-950/20 p-3">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                        <Flame className="h-3.5 w-3.5" />
                        Đồng hồ Áp lực
                      </div>
                      <p className="mt-1 text-[11px] text-zinc-300">
                        Chọn <strong>An toàn</strong> mãi sẽ đẩy áp lực tăng
                        nhanh (+14%). Đạt <strong>≥ 80%</strong> bị{' '}
                        <strong>-1 D20</strong>.
                      </p>
                    </div>
                  </div>

                  <p className="rounded-xl border border-white/10 bg-zinc-900/50 px-4 py-3 text-xs text-zinc-400">
                    💡 <strong className="text-zinc-200">Mẹo:</strong> Bạn có thể
                    bấm <strong>Nghe đọc / Tự đọc</strong> để nghe giọng tiếng
                    Việt, bấm trực tiếp nút <strong>Dùng</strong> trên vật phẩm
                    hồi phục trong tab Túi đồ, hoặc tự gõ hành động bất kỳ ở ô
                    phía dưới.
                  </p>
                </>
              )}

              {tab === 'mechanics' && (
                <>
                  <div className="rounded-xl border border-white/10 bg-zinc-900/60 p-4">
                    <h3 className="flex items-center gap-1.5 font-mono-rpg text-xs font-bold uppercase tracking-wider text-cyan-300">
                      <Dices className="h-4 w-4" />
                      1. Xúc xắc D20 & Điểm cộng thật
                    </h3>
                    <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                      <div className="rounded-lg bg-black/40 p-2.5">
                        <span className="font-mono-rpg font-bold text-rose-400">
                          1: CRITICAL FAIL
                        </span>
                        <p className="text-[11px] text-zinc-400">
                          Luôn thất bại thảm hại
                        </p>
                      </div>
                      <div className="rounded-lg bg-black/40 p-2.5">
                        <span className="font-mono-rpg font-bold text-amber-300">
                          2–9 (Ác Mộng: 2–11): FAIL
                        </span>
                        <p className="text-[11px] text-zinc-400">
                          Thất bại, mất HP/Sanity
                        </p>
                      </div>
                      <div className="rounded-lg bg-black/40 p-2.5">
                        <span className="font-mono-rpg font-bold text-emerald-300">
                          10–17 (Ác Mộng: 12–17): SUCCESS
                        </span>
                        <p className="text-[11px] text-zinc-400">
                          Thành công, tiến cốt truyện
                        </p>
                      </div>
                      <div className="rounded-lg bg-black/40 p-2.5">
                        <span className="font-mono-rpg font-bold text-cyan-300">
                          18–20: CRITICAL SUCCESS
                        </span>
                        <p className="text-[11px] text-zinc-400">
                          Giảm -8% Áp lực, thưởng lớn
                        </p>
                      </div>
                    </div>
                    <p className="mt-2.5 text-xs text-zinc-300">
                      <strong className="text-white">Điểm cộng/trừ:</strong>{' '}
                      <span className="text-cyan-300">+3</span> đúng Vật phẩm •{' '}
                      <span className="text-emerald-300">+2</span> Sở trường
                      Class • <span className="text-amber-300">+4 / -3</span>{' '}
                      Mini-game QTE • <span className="text-rose-300">-2</span>{' '}
                      Sanity &lt; 35 • <span className="text-rose-300">-1</span>{' '}
                      Áp lực ≥ 80%.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    <div className="rounded-xl border border-cyan-500/30 bg-cyan-950/20 p-3">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-300">
                        <Zap className="h-3.5 w-3.5" />
                        QTE 3 giây
                      </div>
                      <p className="mt-1 text-[11px] text-zinc-300">
                        Kích hoạt ở pha <strong>Nguy hiểm</strong> & mốc Cao
                        trào (Lượt 4, 9, 13–14). Bấm <code>Space</code> chuẩn để
                        ăn <strong>+4 D20</strong>!
                      </p>
                    </div>
                    <div className="rounded-xl border border-violet-500/30 bg-violet-950/20 p-3">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-violet-300">
                        <RotateCcw className="h-3.5 w-3.5" />⏳ Đảo Chiều (Echo)
                      </div>
                      <p className="mt-1 text-[11px] text-zinc-300">
                        Mỗi ván có <strong>2 Echo</strong> (Ác Mộng: 1). Dùng
                        ngay sau lượt D20 thất bại (-10 Sanity) để quay ngược và
                        tung lại với <strong>+2 D20</strong>.
                      </p>
                    </div>
                    <div className="rounded-xl border border-rose-500/30 bg-rose-950/20 p-3">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-rose-300">
                        <Timer className="h-3.5 w-3.5" />
                        Panic Timer 15s
                      </div>
                      <p className="mt-1 text-[11px] text-zinc-300">
                        Khi cảnh báo <strong>Nguy hiểm</strong>, bạn chỉ có 15
                        giây để chọn trước khi nhân vật bị hoảng loạn (-3 D20).
                      </p>
                    </div>
                  </div>
                </>
              )}

              {tab === 'endings' && (
                <div className="space-y-2.5">
                  <div className="flex items-start gap-3 rounded-xl border border-emerald-500/35 bg-emerald-950/20 p-3.5">
                    <Trophy className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                    <div>
                      <h4 className="font-mono-rpg text-xs font-bold text-emerald-300">
                        TRUE ENDING — Chiến thắng hoàn hảo
                      </h4>
                      <p className="mt-0.5 text-xs text-zinc-300">
                        Sống sót đến Hồi 3, thu thập đủ{' '}
                        <strong className="text-white">≥ 3 Manh mối</strong> và
                        vượt qua thử thách cuối cùng.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 rounded-xl border border-amber-400/45 bg-amber-950/20 p-3.5">
                    <KeyRound className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
                    <div>
                      <h4 className="font-mono-rpg text-xs font-bold text-amber-300">
                        SECRET ENDING — Kết cục Bí mật (Hiếm nhất)
                      </h4>
                      <p className="mt-0.5 text-xs text-zinc-300">
                        Tung được{' '}
                        <strong className="text-white">
                          CRITICAL SUCCESS (18–20)
                        </strong>{' '}
                        trong Hồi 2 (Lượt 5–9) để nhận{' '}
                        <strong className="text-amber-200">
                          Chìa khóa Bí mật
                        </strong>
                        , sau đó chọn thẻ vàng <strong>[BÍ MẬT]</strong> ở Hồi
                        3.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 rounded-xl border border-violet-500/35 bg-violet-950/20 p-3.5">
                    <Eye className="mt-0.5 h-5 w-5 shrink-0 text-violet-400" />
                    <div>
                      <h4 className="font-mono-rpg text-xs font-bold text-violet-300">
                        DARK ENDING — Chiến thắng đánh đổi
                      </h4>
                      <p className="mt-0.5 text-xs text-zinc-300">
                        Sống sót tới cuối Hồi 3 nhưng thiếu manh mối (&lt; 3),
                        hoặc chủ động chọn thỏa hiệp/hy sinh.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 rounded-xl border border-rose-500/35 bg-rose-950/20 p-3.5">
                    <Skull className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
                    <div>
                      <h4 className="font-mono-rpg text-xs font-bold text-rose-300">
                        BAD ENDING — Thất bại
                      </h4>
                      <p className="mt-0.5 text-xs text-zinc-300">
                        HP hoặc Sanity về 0, hoặc thất bại thảm hại ở quyết định
                        cuối. <em>(Vẫn có thể dùng ⏳ Đảo Chiều để cứu vãn nếu
                        còn điểm Echo!)</em>
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex justify-end border-t border-white/10 bg-zinc-900/50 px-5 py-3">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl bg-white px-5 py-2 text-xs font-bold text-zinc-950 transition hover:bg-zinc-200 cursor-pointer"
              >
                Đã hiểu, vào chơi!
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
