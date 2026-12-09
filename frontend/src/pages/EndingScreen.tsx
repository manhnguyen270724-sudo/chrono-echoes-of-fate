import { motion } from 'framer-motion';
import {
  Trophy,
  Skull,
  Eye,
  Flame,
  RotateCcw,
  Heart,
  Brain,
  Search,
  Compass,
} from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { StoryBanner } from '../components/StoryBanner';
import { AudioToggle } from '../components/AudioToggle';
import { EndingType } from '../types/game';

const ENDING_META: Record<
  Exclude<EndingType, 'NONE'>,
  {
    badge: string;
    title: string;
    accent: string;
    border: string;
    Icon: typeof Trophy;
  }
> = {
  TRUE: {
    badge: 'TRUE ENDING',
    title: 'Bình Minh Định Mệnh',
    accent: 'from-emerald-400 to-cyan-300',
    border:
      'border-emerald-500/50 shadow-[0_0_45px_-10px_rgba(16,185,129,0.45)]',
    Icon: Trophy,
  },
  SECRET: {
    badge: 'SECRET ENDING',
    title: 'Chân Tướng Ẩn Giấu',
    accent: 'from-violet-300 to-fuchsia-300',
    border:
      'border-violet-500/55 shadow-[0_0_45px_-10px_rgba(139,92,246,0.5)]',
    Icon: Eye,
  },
  DARK: {
    badge: 'DARK ENDING',
    title: 'Bóng Tối Vĩnh Hằng',
    accent: 'from-amber-300 to-orange-400',
    border: 'border-amber-500/50 shadow-[0_0_45px_-10px_rgba(245,158,11,0.45)]',
    Icon: Flame,
  },
  BAD: {
    badge: 'BAD ENDING',
    title: 'Khúc Bi Tráng Đứt Quãng',
    accent: 'from-rose-400 to-red-500',
    border: 'border-rose-500/55 shadow-[0_0_45px_-10px_rgba(244,63,94,0.5)]',
    Icon: Skull,
  },
};

export function EndingScreen() {
  const { session, resetToStart, triggerEchoReroll, isSubmittingAction } =
    useGameStore();
  if (!session) return null;

  const latestTurn = session.turns[session.turns.length - 1];
  const endingKey: Exclude<EndingType, 'NONE'> =
    session.endingType === 'NONE' ? 'TRUE' : session.endingType;
  const meta = ENDING_META[endingKey];
  const Icon = meta.Icon;

  return (
    <div className="relative min-h-screen bg-[#09090b] px-4 py-6 text-zinc-100 sm:px-6 lg:py-10">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6 flex items-center justify-between">
          <span className="font-display text-sm font-bold tracking-[0.2em] text-zinc-300">
            CHRONO: ECHOES OF FATE
          </span>
          <AudioToggle />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className={`space-y-6 rounded-3xl border bg-zinc-900/75 p-5 backdrop-blur-md sm:p-8 ${meta.border}`}
        >
          {/* Ending Header */}
          <div className="text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-black/50">
              <Icon className="h-7 w-7 text-white" />
            </div>
            <p className="font-mono-rpg text-xs font-bold tracking-[0.3em] text-zinc-400">
              {meta.badge}
            </p>
            <h1
              className={`font-display mt-1.5 bg-gradient-to-r bg-clip-text text-3xl font-extrabold text-transparent sm:text-4xl ${meta.accent}`}
            >
              {meta.title}
            </h1>
            <p className="mt-2 text-xs text-zinc-400">
              {session.worldTitle} • {session.playerName} (
              {session.characterClass})
            </p>
          </div>

          {/* Final Scene Banner */}
          {latestTurn && (
            <StoryBanner
              sessionId={session.id}
              world={session.world}
              turnNumber={latestTurn.turnNumber}
              imagePrompt={latestTurn.imagePrompt}
              location={latestTurn.location}
              currentAct={latestTurn.currentAct}
              mood={latestTurn.mood}
              npcPresent={latestTurn.npcPresent}
            />
          )}

          {/* Epilogue Narrative */}
          {latestTurn && (
            <div className="space-y-3 rounded-2xl border border-white/10 bg-zinc-950/70 p-5 text-[15px] leading-7 text-zinc-100 sm:text-base sm:leading-8">
              {latestTurn.narrative.split(/\n+/).map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
            </div>
          )}

          {/* Journey Summary Stats */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-white/10 bg-zinc-950/70 p-3.5 text-center">
              <Compass className="mx-auto mb-1 h-4 w-4 text-cyan-400" />
              <div className="font-mono-rpg text-xl font-bold text-white">
                {session.turn}
              </div>
              <div className="text-[11px] text-zinc-400">Số lượt đi</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-zinc-950/70 p-3.5 text-center">
              <Heart className="mx-auto mb-1 h-4 w-4 text-rose-400" />
              <div className="font-mono-rpg text-xl font-bold text-white">
                {session.hp}
              </div>
              <div className="text-[11px] text-zinc-400">HP còn lại</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-zinc-950/70 p-3.5 text-center">
              <Brain className="mx-auto mb-1 h-4 w-4 text-violet-400" />
              <div className="font-mono-rpg text-xl font-bold text-white">
                {session.sanity}
              </div>
              <div className="text-[11px] text-zinc-400">Sanity còn lại</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-zinc-950/70 p-3.5 text-center">
              <Search className="mx-auto mb-1 h-4 w-4 text-amber-400" />
              <div className="font-mono-rpg text-xl font-bold text-white">
                {session.clues.length}
              </div>
              <div className="text-[11px] text-zinc-400">Manh mối</div>
            </div>
          </div>

          {/* Collected Clues */}
          {session.clues.length > 0 && (
            <div className="rounded-2xl border border-white/10 bg-zinc-950/60 p-4">
              <h3 className="mb-2.5 font-mono-rpg text-xs font-bold uppercase tracking-wider text-violet-300">
                Manh mối đã khám phá
              </h3>
              <ul className="space-y-1.5 text-xs text-zinc-300">
                {session.clues.map((c, i) => (
                  <li key={i}>
                    <span className="mr-1.5 font-mono-rpg text-violet-400">
                      #{i + 1}
                    </span>
                    {c}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Action CTA */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {session.canEchoReroll && endingKey === 'BAD' && (
              <button
                type="button"
                disabled={isSubmittingAction}
                onClick={triggerEchoReroll}
                className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-6 py-3 text-sm font-bold text-zinc-950 shadow-lg shadow-cyan-950/50 transition hover:bg-cyan-400 disabled:opacity-50 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                <span>
                  ⏳ Đảo Chiều Cứu Vãn ({session.echoCharges} Echo còn lại)
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={resetToStart}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-zinc-950 transition hover:bg-zinc-200 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Bắt Đầu Hành Trình Mới</span>
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
