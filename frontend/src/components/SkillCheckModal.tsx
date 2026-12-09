import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Cpu, HeartPulse, Zap, X } from 'lucide-react';
import { WorldId } from '../types/game';
import { sfx } from '../utils/soundEffects';

export interface SkillCheckOutcome {
  bonus: number;
  label: string;
  success: boolean;
}

interface SkillCheckModalProps {
  world: WorldId;
  actionText: string;
  onComplete: (outcome: SkillCheckOutcome) => void;
  onCancel: () => void;
}

export function SkillCheckModal({
  world,
  actionText,
  onComplete,
  onCancel,
}: SkillCheckModalProps) {
  const isScifi = world === 'SCIFI';

  // Sci-Fi Timing Hack state
  const [cursor, setCursor] = useState(5);
  const targetStart = useRef(36 + Math.floor(Math.random() * 24)); // 36..59%
  const targetWidth = 24;

  // School Heartbeat Hold state
  const [needle, setNeedle] = useState(50);
  const [isHolding, setIsHolding] = useState(false);
  const [progress, setProgress] = useState(0); // 0..100 over 3s
  const inZoneMs = useRef(0);
  const totalMs = useRef(0);
  const finishedRef = useRef(false);
  const [resultBanner, setResultBanner] = useState<SkillCheckOutcome | null>(
    null,
  );

  const finish = (outcome: SkillCheckOutcome) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setResultBanner(outcome);
    sfx.playDiceOutcome(outcome.success, outcome.success);
    window.setTimeout(() => {
      onComplete(outcome);
    }, 600);
  };

  // Sci-Fi: Oscillating cursor + 3.8s timeout
  useEffect(() => {
    if (!isScifi) return;
    let dir = 1;
    let pos = 5;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      if (finishedRef.current) return;
      const elapsed = now - startTime;
      if (elapsed >= 3800) {
        finish({ bonus: -3, label: 'Hết giờ Hack', success: false });
        return;
      }
      pos += dir * 2.15;
      if (pos >= 98) {
        pos = 98;
        dir = -1;
      } else if (pos <= 2) {
        pos = 2;
        dir = 1;
      }
      setCursor(pos);
      setProgress(Math.min(100, (elapsed / 3800) * 100));
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isScifi]);

  // Sci-Fi trigger
  const handleScifiStrike = () => {
    if (!isScifi || finishedRef.current) return;
    const hit =
      cursor >= targetStart.current &&
      cursor <= targetStart.current + targetWidth;
    finish(
      hit
        ? { bonus: 4, label: 'Hack chuẩn xác', success: true }
        : { bonus: -3, label: 'Lệch nhịp hack', success: false },
    );
  };

  // School: 3-second heartbeat stabilization
  useEffect(() => {
    if (isScifi) return;
    let pos = 50;
    let lastTime = performance.now();
    const startTime = lastTime;
    let rafId = 0;

    const tick = (now: number) => {
      if (finishedRef.current) return;
      const dt = Math.min(50, now - lastTime);
      lastTime = now;
      const elapsed = now - startTime;

      const drift = (Math.sin(elapsed / 260) * 0.045 + (isHolding ? 0.095 : -0.085)) * dt;
      pos = Math.max(5, Math.min(95, pos + drift));
      setNeedle(pos);

      totalMs.current += dt;
      if (pos >= 32 && pos <= 68) {
        inZoneMs.current += dt;
      }

      const pct = Math.min(100, (elapsed / 3000) * 100);
      setProgress(pct);

      if (elapsed >= 3000) {
        const ratio = inZoneMs.current / Math.max(1, totalMs.current);
        const passed = ratio >= 0.55;
        finish(
          passed
            ? { bonus: 4, label: 'Bình tĩnh tuyệt đối', success: true }
            : { bonus: -3, label: 'Hoảng loạn mất nhịp', success: false },
        );
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isScifi, isHolding]);

  // Spacebar support
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        if (isScifi) {
          handleScifiStrike();
        } else {
          setIsHolding(true);
        }
      } else if (e.code === 'Escape' && !finishedRef.current) {
        onCancel();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !isScifi) {
        setIsHolding(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        className={`w-full max-w-md rounded-2xl border bg-zinc-950 p-5 shadow-2xl ${
          isScifi
            ? 'border-cyan-400/50 shadow-cyan-950/60'
            : 'border-violet-400/50 shadow-violet-950/60'
        }`}
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {isScifi ? (
              <Cpu className="h-4 w-4 text-cyan-400" />
            ) : (
              <HeartPulse className="h-4 w-4 text-violet-400" />
            )}
            <span className="font-mono-rpg text-xs font-bold uppercase tracking-wider text-zinc-200">
              {isScifi ? 'KỸ NĂNG: TIMING HACK' : 'KỸ NĂNG: NÍN THỞ GIỮ NHỊP'}
            </span>
          </div>
          {!resultBanner && (
            <button
              type="button"
              onClick={onCancel}
              className="rounded-md p-1 text-zinc-500 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <p className="mb-4 line-clamp-2 text-xs text-zinc-400">
          Hành động: <strong className="text-zinc-200">{actionText}</strong>
        </p>

        {/* Interactive Bar */}
        <div className="relative mb-4 h-12 w-full overflow-hidden rounded-xl border border-white/15 bg-zinc-900">
          {isScifi ? (
            <>
              {/* Cyan target zone */}
              <div
                style={{
                  left: `${targetStart.current}%`,
                  width: `${targetWidth}%`,
                }}
                className="absolute inset-y-0 border-x-2 border-cyan-300 bg-cyan-500/30"
              />
              {/* Moving cursor */}
              <div
                style={{ left: `${cursor}%` }}
                className="absolute inset-y-1 w-2 -translate-x-1/2 rounded-full bg-white shadow-[0_0_12px_#fff]"
              />
            </>
          ) : (
            <>
              {/* Safe violet zone (32%..68%) */}
              <div
                style={{ left: '32%', width: '36%' }}
                className="absolute inset-y-0 border-x-2 border-violet-300 bg-violet-500/25"
              />
              {/* Drifting heartbeat marker */}
              <div
                style={{ left: `${needle}%` }}
                className={`absolute inset-y-1.5 w-3 -translate-x-1/2 rounded-full shadow-lg transition-colors ${
                  needle >= 32 && needle <= 68
                    ? 'bg-emerald-400 shadow-emerald-400/60'
                    : 'bg-rose-500 shadow-rose-500/60'
                }`}
              />
            </>
          )}
        </div>

        {/* Time Progress Bar */}
        <div className="mb-4 h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
          <div
            style={{ width: `${100 - progress}%` }}
            className={`h-full transition-all duration-75 ${
              isScifi ? 'bg-cyan-400' : 'bg-violet-400'
            }`}
          />
        </div>

        {/* Result or Action Button */}
        {resultBanner ? (
          <div
            className={`rounded-xl border py-3 text-center font-mono-rpg text-sm font-bold ${
              resultBanner.success
                ? 'border-emerald-400/50 bg-emerald-950/50 text-emerald-300'
                : 'border-rose-500/50 bg-rose-950/50 text-rose-300'
            }`}
          >
            {resultBanner.bonus > 0
              ? `+${resultBanner.bonus}`
              : resultBanner.bonus}{' '}
            D20 — {resultBanner.label}
          </div>
        ) : isScifi ? (
          <button
            type="button"
            onClick={handleScifiStrike}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 py-3 text-sm font-bold text-zinc-950 transition hover:bg-cyan-400 cursor-pointer"
          >
            <Zap className="h-4 w-4 fill-current" />
            <span>CHỐT XUNG (Hoặc bấm Space)</span>
          </button>
        ) : (
          <button
            type="button"
            onMouseDown={() => setIsHolding(true)}
            onMouseUp={() => setIsHolding(false)}
            onMouseLeave={() => setIsHolding(false)}
            onTouchStart={() => setIsHolding(true)}
            onTouchEnd={() => setIsHolding(false)}
            className={`flex w-full select-none items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold transition cursor-pointer ${
              isHolding
                ? 'bg-violet-500 text-white'
                : 'bg-violet-600/80 text-violet-100 hover:bg-violet-500'
            }`}
          >
            <HeartPulse className="h-4 w-4" />
            <span>GIỮ / THẢ ĐỂ ỔN ĐỊNH NHỊP TIM (Hoặc phím Space)</span>
          </button>
        )}

        <p className="mt-2.5 text-center text-[11px] text-zinc-500">
          {isScifi
            ? 'Trúng vùng xanh: +4 D20 • Trượt: -3 D20'
            : 'Giữ vạch trong vùng tím suốt 3 giây: +4 D20 • Trượt: -3 D20'}
        </p>
      </motion.div>
    </div>
  );
}
