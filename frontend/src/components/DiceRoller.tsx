import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Dices, Sparkles, Skull, CheckCircle2, AlertTriangle } from 'lucide-react';
import { DiceRollResult } from '../types/game';

interface DiceRollerProps {
  isRolling: boolean;
  result: DiceRollResult | null;
}

const OUTCOME_STYLES: Record<
  DiceRollResult['outcome'],
  { border: string; bg: string; text: string; badge: string }
> = {
  CRITICAL_FAIL: {
    border: 'border-rose-500/60',
    bg: 'bg-rose-950/60',
    text: 'text-rose-300',
    badge: 'CRITICAL FAIL',
  },
  FAIL: {
    border: 'border-amber-500/50',
    bg: 'bg-amber-950/50',
    text: 'text-amber-300',
    badge: 'FAIL',
  },
  SUCCESS: {
    border: 'border-emerald-500/50',
    bg: 'bg-emerald-950/50',
    text: 'text-emerald-300',
    badge: 'SUCCESS',
  },
  CRITICAL_SUCCESS: {
    border: 'border-cyan-400/70',
    bg: 'bg-cyan-950/60',
    text: 'text-cyan-200',
    badge: 'CRITICAL SUCCESS',
  },
};

export function DiceRoller({ isRolling, result }: DiceRollerProps) {
  const [displayNumber, setDisplayNumber] = useState<number>(20);

  useEffect(() => {
    if (!isRolling) return;
    const interval = window.setInterval(() => {
      setDisplayNumber(Math.floor(Math.random() * 20) + 1);
    }, 65);
    return () => window.clearInterval(interval);
  }, [isRolling]);

  const show = isRolling || result !== null;
  const style = result ? OUTCOME_STYLES[result.outcome] : null;

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, y: -12, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.96 }}
          transition={{ duration: 0.25 }}
          className={`flex items-center justify-between gap-4 rounded-xl border px-4 py-3 backdrop-blur-md ${
            isRolling
              ? 'border-violet-500/45 bg-violet-950/40'
              : `${style?.border} ${style?.bg}`
          }`}
        >
          <div className="flex items-center gap-3.5">
            <motion.div
              animate={
                isRolling
                  ? { rotate: [0, 120, 240, 360], scale: [1, 1.12, 0.95, 1] }
                  : { rotate: 0, scale: 1 }
              }
              transition={
                isRolling
                  ? { repeat: Infinity, duration: 0.55, ease: 'linear' }
                  : { type: 'spring', stiffness: 320, damping: 18 }
              }
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border font-mono-rpg text-xl font-bold shadow-inner ${
                isRolling
                  ? 'border-violet-400/50 bg-violet-500/20 text-violet-200'
                  : `${style?.border} bg-black/40 ${style?.text}`
              }`}
            >
              {isRolling ? displayNumber : result?.total ?? result?.roll}
            </motion.div>

            <div>
              <div className="flex items-center gap-2">
                <Dices className="h-4 w-4 text-zinc-400" />
                <span className="font-mono-rpg text-xs uppercase tracking-wider text-zinc-400">
                  {isRolling ? 'Đang tung xúc xắc D20...' : 'Kết quả Xúc xắc D20'}
                </span>
              </div>
              {isRolling ? (
                <p className="text-sm font-medium text-violet-200">
                  Định mệnh đang xoay vần...
                </p>
              ) : (
                result && (
                  <>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2">
                      <span
                        className={`font-mono-rpg text-xs font-bold tracking-wider ${style?.text}`}
                      >
                        {style?.badge}
                      </span>
                      <span className="text-sm font-medium text-zinc-100">
                        — {result.label}
                      </span>
                    </div>
                    {result.modifier !== 0 && (
                      <p className="mt-0.5 font-mono-rpg text-[11px] text-zinc-300/90">
                        Gieo {result.roll}{' '}
                        <span
                          className={
                            result.modifier > 0
                              ? 'text-emerald-300'
                              : 'text-rose-300'
                          }
                        >
                          {result.modifier > 0
                            ? `+ ${result.modifier}`
                            : `- ${Math.abs(result.modifier)}`}
                        </span>{' '}
                        = {result.total}{' '}
                        {result.bonusReason && (
                          <span className="text-zinc-400">
                            ({result.bonusReason})
                          </span>
                        )}
                      </p>
                    )}
                  </>
                )
              )}
            </div>
          </div>

          {!isRolling && result && (
            <div className={`shrink-0 ${style?.text}`}>
              {result.outcome === 'CRITICAL_SUCCESS' && (
                <Sparkles className="h-6 w-6" />
              )}
              {result.outcome === 'SUCCESS' && (
                <CheckCircle2 className="h-6 w-6" />
              )}
              {result.outcome === 'FAIL' && (
                <AlertTriangle className="h-6 w-6" />
              )}
              {result.outcome === 'CRITICAL_FAIL' && (
                <Skull className="h-6 w-6" />
              )}
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
