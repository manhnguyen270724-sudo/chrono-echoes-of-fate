import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Heart,
  Brain,
  Backpack,
  Search,
  ScrollText,
  Sparkles,
  AlertCircle,
  Dices,
  Flame,
  KeyRound,
  HeartPulse,
} from 'lucide-react';
import { GameSession, GameTurn } from '../types/game';
import { getMoodTheme } from '../utils/moodTheme';
import { useGameStore } from '../store/useGameStore';

interface StatusSidebarProps {
  session: GameSession;
  latestTurn: GameTurn;
}

type SidebarTab = 'inventory' | 'clues' | 'history';

const CONSUMABLE_KEYWORDS = [
  'ống tiêm nano',
  'bùa hộ mệnh',
  'sơ cứu',
  'băng gạc',
  'thuốc hồi',
  'an thần',
  'y tế',
  'nước tăng lực',
];

function isConsumable(itemName: string): boolean {
  const lower = itemName.trim().toLowerCase();
  return CONSUMABLE_KEYWORDS.some((kw) => lower.includes(kw));
}

export function StatusSidebar({ session, latestTurn }: StatusSidebarProps) {
  const [activeTab, setActiveTab] = useState<SidebarTab>('inventory');
  const { useConsumableItem, isUsingItem, isSubmittingAction } = useGameStore();
  const moodTheme = getMoodTheme(session.mood);

  return (
    <aside
      className={`flex flex-col gap-4 rounded-2xl border bg-zinc-900/70 p-4 backdrop-blur-md transition-all duration-500 ${moodTheme.borderGlow}`}
    >
      {/* Character Profile */}
      <div className="border-b border-white/10 pb-3.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-mono-rpg text-[10px] uppercase tracking-widest text-violet-400">
              {session.worldTitle}
            </p>
            <h2 className="mt-0.5 text-lg font-bold text-white">
              {session.playerName}
            </h2>
            <p className="text-xs font-medium text-zinc-400">
              {session.characterClass}
            </p>
          </div>
          <div className="flex flex-col items-end gap-1">
            <span className="rounded-lg border border-white/10 bg-zinc-950/80 px-2 py-1 font-mono-rpg text-[11px] font-semibold text-zinc-300">
              Hồi {session.currentAct}/3
            </span>
            <div className="flex items-center gap-1">
              {session.difficulty === 'NIGHTMARE' && (
                <span className="rounded bg-rose-500/20 px-1.5 py-0.5 font-mono-rpg text-[9px] font-bold text-rose-300">
                  ÁC MỘNG
                </span>
              )}
              <span
                title="Điểm Đảo Chiều (Reroll khi tung D20 thất bại)"
                className="rounded bg-cyan-500/15 px-1.5 py-0.5 font-mono-rpg text-[9px] font-bold text-cyan-300"
              >
                ⏳ Echo: {session.echoCharges}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-3 space-y-1.5 text-xs">
          <div className="flex items-start gap-1.5 text-emerald-300/90">
            <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              <strong className="text-emerald-200">Nội tại:</strong>{' '}
              {session.perk}
            </span>
          </div>
          <div className="flex items-start gap-1.5 text-rose-300/90">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              <strong className="text-rose-200">Điểm yếu:</strong>{' '}
              {session.flaw}
            </span>
          </div>
        </div>

        {/* Secret Key Unlock Indicator */}
        {session.hasSecretKey && (
          <div className="mt-2.5 flex items-center gap-2 rounded-lg border border-amber-400/40 bg-amber-500/15 px-2.5 py-1.5 text-[11px] font-medium text-amber-200">
            <KeyRound className="h-3.5 w-3.5 shrink-0 text-amber-300" />
            <span>Đã mở khóa Chìa khóa Bí mật!</span>
          </div>
        )}
      </div>

      {/* Animated HP, Sanity & Threat Clock Bars */}
      <div className="space-y-3 border-b border-white/10 pb-4">
        {/* HP */}
        <div>
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 font-semibold text-rose-300">
              <Heart className="h-3.5 w-3.5 fill-rose-500/40 text-rose-400" />
              Máu (HP)
            </span>
            <div className="flex items-center gap-2 font-mono-rpg">
              {latestTurn.hpChange !== 0 && (
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                    latestTurn.hpChange > 0
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-rose-500/20 text-rose-300'
                  }`}
                >
                  {latestTurn.hpChange > 0
                    ? `+${latestTurn.hpChange}`
                    : latestTurn.hpChange}
                </span>
              )}
              <span className="font-bold text-zinc-100">{session.hp}/100</span>
            </div>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-zinc-950 ring-1 ring-white/10">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-rose-600 via-red-500 to-rose-400"
              initial={false}
              animate={{ width: `${Math.max(0, Math.min(100, session.hp))}%` }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
            />
          </div>
        </div>

        {/* Sanity */}
        <div>
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 font-semibold text-violet-300">
              <Brain className="h-3.5 w-3.5 text-violet-400" />
              Tinh thần (Sanity)
            </span>
            <div className="flex items-center gap-2 font-mono-rpg">
              {latestTurn.sanityChange !== 0 && (
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                    latestTurn.sanityChange > 0
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-violet-500/25 text-violet-300'
                  }`}
                >
                  {latestTurn.sanityChange > 0
                    ? `+${latestTurn.sanityChange}`
                    : latestTurn.sanityChange}
                </span>
              )}
              <span className="font-bold text-zinc-100">
                {session.sanity}/100
              </span>
            </div>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-zinc-950 ring-1 ring-white/10">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-indigo-600 via-violet-500 to-fuchsia-400"
              initial={false}
              animate={{
                width: `${Math.max(0, Math.min(100, session.sanity))}%`,
              }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
            />
          </div>
        </div>

        {/* Threat / Eclipse Clock */}
        <div>
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 font-semibold text-amber-300">
              <Flame className="h-3.5 w-3.5 text-amber-400" />
              {session.threatLabel}
            </span>
            <div className="flex items-center gap-2 font-mono-rpg">
              {latestTurn.threatChange !== 0 && (
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                    latestTurn.threatChange < 0
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-amber-500/20 text-amber-300'
                  }`}
                >
                  {latestTurn.threatChange > 0
                    ? `+${latestTurn.threatChange}%`
                    : `${latestTurn.threatChange}%`}
                </span>
              )}
              <span className="font-bold text-zinc-100">
                {session.threatLevel}%
              </span>
            </div>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-950 ring-1 ring-white/10">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500"
              initial={false}
              animate={{
                width: `${Math.max(0, Math.min(100, session.threatLevel))}%`,
              }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
            />
          </div>
        </div>

        {latestTurn.statReason && (
          <p className="rounded-lg border border-white/5 bg-zinc-950/60 px-2.5 py-1.5 text-[11px] italic text-zinc-400">
            {latestTurn.statReason}
          </p>
        )}
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-3 gap-1 rounded-xl bg-zinc-950/80 p-1">
        <button
          type="button"
          onClick={() => setActiveTab('inventory')}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium transition cursor-pointer ${
            activeTab === 'inventory'
              ? 'bg-zinc-800 text-white shadow'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Backpack className="h-3.5 w-3.5" />
          <span>Túi ({session.inventory.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('clues')}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium transition cursor-pointer ${
            activeTab === 'clues'
              ? 'bg-zinc-800 text-white shadow'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Search className="h-3.5 w-3.5" />
          <span>Manh mối ({session.clues.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('history')}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium transition cursor-pointer ${
            activeTab === 'history'
              ? 'bg-zinc-800 text-white shadow'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <ScrollText className="h-3.5 w-3.5" />
          <span>Nhật ký</span>
        </button>
      </div>

      {/* Tab Content */}
      <div className="max-h-[300px] min-h-[150px] overflow-y-auto pr-1 lg:max-h-[380px]">
        {activeTab === 'inventory' && (
          <div className="space-y-2">
            {session.inventory.length === 0 ? (
              <p className="py-6 text-center text-xs text-zinc-500">
                Túi đồ đang trống.
              </p>
            ) : (
              session.inventory.map((item) => {
                const usable = !session.isCompleted && isConsumable(item);
                const isSecretItem =
                  item.toLowerCase() === session.secretKeyName.toLowerCase();
                return (
                  <div
                    key={item}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
                      isSecretItem
                        ? 'border-amber-400/45 bg-amber-950/30 text-amber-100'
                        : 'border-white/10 bg-zinc-950/60 text-zinc-200'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                          isSecretItem ? 'bg-amber-300' : 'bg-cyan-400'
                        }`}
                      />
                      <span className="truncate">{item}</span>
                    </div>
                    {usable && (
                      <button
                        type="button"
                        disabled={isUsingItem || isSubmittingAction}
                        onClick={() => useConsumableItem(item)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-md border border-emerald-400/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-200 transition hover:bg-emerald-500/30 disabled:opacity-40 cursor-pointer"
                      >
                        <HeartPulse className="h-3 w-3" />
                        Dùng
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {activeTab === 'clues' && (
          <div className="space-y-2">
            {session.clues.length === 0 ? (
              <p className="py-6 text-center text-xs text-zinc-500">
                Chưa thu thập được manh mối nào.
              </p>
            ) : (
              session.clues.map((clue, idx) => (
                <div
                  key={`${clue}-${idx}`}
                  className="rounded-xl border border-violet-500/25 bg-violet-950/20 px-3 py-2.5 text-xs leading-relaxed text-violet-100"
                >
                  <span className="mr-1.5 font-mono-rpg text-[10px] font-bold text-violet-400">
                    #{idx + 1}
                  </span>
                  {clue}
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'history' && (
          <div className="space-y-2.5">
            {[...session.turns].reverse().map((t) => (
              <div
                key={t.id}
                className="rounded-xl border border-white/10 bg-zinc-950/60 p-2.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-rpg text-[10px] font-bold text-zinc-400">
                    LƯỢT {t.turnNumber} • HỒI {t.currentAct}
                  </span>
                  {t.diceRoll !== null && (
                    <span className="inline-flex items-center gap-1 rounded bg-white/10 px-1.5 py-0.5 font-mono-rpg text-[10px] text-zinc-200">
                      <Dices className="h-2.5 w-2.5" />
                      D20: {t.diceTotal ?? t.diceRoll}
                    </span>
                  )}
                </div>
                {t.actionText && (
                  <p className="mt-1 font-medium text-violet-300">
                    ▸ {t.actionText}
                  </p>
                )}
                {t.randomEvent && (
                  <p className="mt-1 text-[11px] text-amber-300/90">
                    ⚡ {t.randomEvent}
                  </p>
                )}
                <p className="mt-1 line-clamp-2 text-[11px] text-zinc-400">
                  {t.narrative}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
