import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Zap,
  Sparkles,
  PackagePlus,
  PackageMinus,
  Search,
  AlertTriangle,
  Loader2,
  Volume2,
  Square,
  Radio,
  CheckCircle2,
  MessageSquareQuote,
  RotateCcw,
  Timer,
  BookOpen,
} from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { StoryBanner } from '../components/StoryBanner';
import { StatusSidebar } from '../components/StatusSidebar';
import { DiceRoller } from '../components/DiceRoller';
import { ChoiceCards } from '../components/ChoiceCards';
import { AudioToggle } from '../components/AudioToggle';
import { HowToPlayModal } from '../components/HowToPlayModal';
import {
  SkillCheckModal,
  SkillCheckOutcome,
} from '../components/SkillCheckModal';
import { getMoodTheme } from '../utils/moodTheme';
import { voiceNarrator } from '../utils/voiceNarrator';
import { RiskLevel } from '../types/game';

interface PendingSkillAction {
  actionText: string;
  riskLevel: RiskLevel;
  requiredItem?: string | null;
}

export function GameScreen() {
  const {
    session,
    isSubmittingAction,
    isDiceAnimating,
    activeDiceResult,
    itemToast,
    error,
    autoReadEnabled,
    submitAction,
    triggerEchoReroll,
    resetToStart,
    toggleAutoRead,
    clearError,
    clearItemToast,
  } = useGameStore();

  const latestTurn = session?.turns[session.turns.length - 1] ?? null;

  // Typewriter & TTS state
  const [displayedChars, setDisplayedChars] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [pendingSkill, setPendingSkill] = useState<PendingSkillAction | null>(
    null,
  );
  const [panicSeconds, setPanicSeconds] = useState<number>(15);
  const [showRules, setShowRules] = useState(false);

  const fullText = latestTurn?.narrative ?? '';
  const spokenText = latestTurn?.npcDialogue
    ? `${latestTurn.narrative} ${latestTurn.npcPresent?.name ?? 'Nhân vật'} nói: ${latestTurn.npcDialogue}`
    : fullText;
  const isTypingDone = displayedChars >= fullText.length;

  useEffect(() => {
    setDisplayedChars(0);
    setPanicSeconds(15);
    voiceNarrator.stop();
    setIsSpeaking(false);

    if (autoReadEnabled && spokenText) {
      voiceNarrator.speak(spokenText, {
        onStart: () => setIsSpeaking(true),
        onEnd: () => setIsSpeaking(false),
      });
    }
    return () => {
      voiceNarrator.stop();
    };
  }, [latestTurn?.id, autoReadEnabled, spokenText]);

  useEffect(() => {
    if (!fullText || displayedChars >= fullText.length) return;
    const timer = window.setTimeout(() => {
      setDisplayedChars((prev) => Math.min(fullText.length, prev + 3));
    }, 15);
    return () => window.clearTimeout(timer);
  }, [fullText, displayedChars]);

  // 15-second Panic Timer during DANGER mood (pauses when viewing rules or QTE)
  const isPanicActive =
    Boolean(session) &&
    !session?.isCompleted &&
    latestTurn?.mood === 'DANGER' &&
    !isSubmittingAction &&
    !pendingSkill &&
    !showRules;

  useEffect(() => {
    if (!isPanicActive) return;
    const interval = window.setInterval(() => {
      setPanicSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          submitAction(
            'Do dự trong hoảng loạn trước nguy hiểm ập tới',
            'HIGH',
            {
              skillBonus: -3,
              skillLabel: 'Hết giờ phản ứng',
            },
          );
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isPanicActive, latestTurn?.id, submitAction]);

  if (!session || !latestTurn) return null;

  const moodTheme = getMoodTheme(latestTurn.mood);
  const visibleText = fullText.slice(0, displayedChars);
  const lowSanity = session.sanity < 35;

  const handleToggleSpeak = () => {
    if (isSpeaking) {
      voiceNarrator.stop();
      setIsSpeaking(false);
    } else {
      voiceNarrator.speak(spokenText, {
        onStart: () => setIsSpeaking(true),
        onEnd: () => setIsSpeaking(false),
      });
    }
  };

  const handleChoiceSelect = (
    actionText: string,
    riskLevel: RiskLevel,
    requiredItem?: string | null,
  ) => {
    const nextTurn = session.turn + 1;
    const isMilestone = nextTurn === 4 || nextTurn === 9 || nextTurn >= 13;
    const needsSkillCheck =
      riskLevel === 'HIGH' || (isMilestone && riskLevel === 'MEDIUM');

    if (needsSkillCheck) {
      setPendingSkill({ actionText, riskLevel, requiredItem });
    } else {
      submitAction(actionText, riskLevel, { requiredItem });
    }
  };

  const handleSkillComplete = (outcome: SkillCheckOutcome) => {
    if (!pendingSkill) return;
    const action = pendingSkill;
    setPendingSkill(null);
    submitAction(action.actionText, action.riskLevel, {
      requiredItem: action.requiredItem,
      skillBonus: outcome.bonus,
      skillLabel: outcome.label,
    });
  };

  return (
    <div className="relative min-h-screen bg-[#09090b] text-zinc-100">
      <HowToPlayModal isOpen={showRules} onClose={() => setShowRules(false)} />
      {/* Interactive 3-second Skill Check QTE Modal */}
      {pendingSkill && (
        <SkillCheckModal
          world={session.world}
          actionText={pendingSkill.actionText}
          onComplete={handleSkillComplete}
          onCancel={() => setPendingSkill(null)}
        />
      )}

      {/* Dynamic Mood Ambient Glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div
          className={`absolute left-1/4 top-0 h-[420px] w-[420px] rounded-full blur-[150px] transition-colors duration-1000 ${moodTheme.ambientGlow}`}
        />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:py-6">
        {/* Top Navigation Bar */}
        <header className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={resetToStart}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-zinc-900/75 px-3 py-1.5 text-xs font-medium text-zinc-300 backdrop-blur-md transition hover:border-white/25 hover:text-white cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Trang chủ</span>
            </button>
            <span className="font-display hidden text-sm font-bold tracking-[0.18em] text-zinc-200 sm:inline">
              CHRONO: ECHOES OF FATE
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowRules(true)}
              title="Xem luật chơi & hướng dẫn"
              className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/35 bg-violet-500/15 px-3 py-1.5 text-xs font-medium text-violet-200 backdrop-blur-md transition hover:border-violet-400/70 hover:bg-violet-500/25 cursor-pointer"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Luật chơi</span>
            </button>
            {voiceNarrator.isSupported() && (
              <button
                type="button"
                onClick={toggleAutoRead}
                title="Tự động đọc giọng tiếng Việt mỗi khi sang lượt mới"
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium backdrop-blur-md transition cursor-pointer ${
                  autoReadEnabled
                    ? 'border-violet-400/50 bg-violet-500/20 text-violet-200'
                    : 'border-white/10 bg-zinc-900/75 text-zinc-400 hover:border-white/25 hover:text-white'
                }`}
              >
                <Radio className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">
                  Tự đọc: {autoReadEnabled ? 'Bật' : 'Tắt'}
                </span>
              </button>
            )}
            <AudioToggle />
          </div>
        </header>

        {/* Item / Echo Toast */}
        <AnimatePresence>
          {itemToast && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-emerald-500/40 bg-emerald-950/55 px-4 py-3 text-sm text-emerald-100 backdrop-blur-md"
            >
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                <span>{itemToast}</span>
              </div>
              <button
                type="button"
                onClick={clearItemToast}
                className="text-xs font-semibold text-emerald-300 underline hover:text-white cursor-pointer"
              >
                Đóng
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Error Toast */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-rose-500/45 bg-rose-950/60 px-4 py-3 text-sm text-rose-200 backdrop-blur-md"
            >
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
                <span>{error}</span>
              </div>
              <button
                type="button"
                onClick={clearError}
                className="text-xs font-semibold text-rose-300 underline hover:text-white cursor-pointer"
              >
                Đóng
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main 2-Column RPG Grid */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left/Main Story Column */}
          <main className="space-y-4 lg:col-span-8">
            {/* 16:9 Dynamic Visual Novel Scene Banner */}
            <StoryBanner
              sessionId={session.id}
              world={session.world}
              turnNumber={latestTurn.turnNumber}
              imagePrompt={latestTurn.imagePrompt}
              location={latestTurn.location}
              currentAct={latestTurn.currentAct}
              mood={latestTurn.mood}
              npcPresent={latestTurn.npcPresent}
              lowSanity={lowSanity}
            />

            {/* Dice Roller + Echo Reroll ("Đảo Chiều") Banner */}
            <div className="space-y-2.5">
              <DiceRoller
                isRolling={isDiceAnimating}
                result={activeDiceResult}
              />

              {session.canEchoReroll && !isSubmittingAction && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cyan-400/45 bg-cyan-950/35 px-4 py-3 backdrop-blur-md"
                >
                  <div className="text-xs text-cyan-100">
                    <span className="font-mono-rpg font-bold text-cyan-300">
                      ⏳ ĐẢO CHIỀU ĐỊNH MỆNH
                    </span>
                    <p className="mt-0.5 text-zinc-300">
                      Lượt vừa rồi thất bại! Dùng 1 điểm Echo (-10 Sanity) để
                      quay ngược thời gian và tung lại với{' '}
                      <strong className="text-cyan-300">+2 D20</strong>.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={triggerEchoReroll}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-cyan-500 px-3.5 py-2 text-xs font-bold text-zinc-950 transition hover:bg-cyan-400 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Đảo Chiều ({session.echoCharges} còn lại)</span>
                  </button>
                </motion.div>
              )}
            </div>

            {/* Random Event Alert */}
            <AnimatePresence>
              {latestTurn.randomEvent && !isDiceAnimating && (
                <motion.div
                  key={`event-${latestTurn.id}`}
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-start gap-3 rounded-xl border border-amber-500/40 bg-amber-950/35 px-4 py-3 text-xs text-amber-100 backdrop-blur-md"
                >
                  <Zap className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                  <div>
                    <span className="font-mono-rpg font-bold uppercase tracking-wider text-amber-300">
                      Biến cố ngẫu nhiên:
                    </span>{' '}
                    <span>{latestTurn.randomEvent}</span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Narrative + NPC Dialogue Panel */}
            <div
              onClick={() => {
                if (!isTypingDone) setDisplayedChars(fullText.length);
              }}
              title={!isTypingDone ? 'Bấm để hiển thị toàn bộ ngay' : undefined}
              className={`rounded-2xl border bg-zinc-900/75 p-5 backdrop-blur-md transition-all duration-500 sm:p-6 ${moodTheme.borderGlow} ${
                !isTypingDone ? 'cursor-pointer' : ''
              }`}
            >
              {/* Narrative Toolbar */}
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5 text-xs text-zinc-400">
                <div className="flex min-w-0 items-center gap-2">
                  <Sparkles className="h-3.5 w-3.5 shrink-0 text-violet-400" />
                  <span className="truncate">
                    {latestTurn.actionText ? (
                      <>
                        Hành động:{' '}
                        <strong className="text-zinc-200">
                          {latestTurn.actionText}
                        </strong>
                      </>
                    ) : (
                      <strong className="text-zinc-200">
                        Khởi đầu hành trình — Hồi 1
                      </strong>
                    )}
                  </span>
                </div>

                {voiceNarrator.isSupported() && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleSpeak();
                    }}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                      isSpeaking
                        ? 'border-rose-400/50 bg-rose-500/20 text-rose-200'
                        : 'border-white/10 bg-zinc-950/70 text-zinc-300 hover:border-violet-400/50 hover:text-white'
                    }`}
                  >
                    {isSpeaking ? (
                      <>
                        <Square className="h-3 w-3 fill-current" />
                        <span>Dừng đọc</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="h-3.5 w-3.5 text-violet-400" />
                        <span>Nghe đọc</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* Short Punchy Scene Narrative */}
              <div className="space-y-3 text-[15px] leading-7 text-zinc-100 sm:text-base sm:leading-8">
                {visibleText.split(/\n+/).map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
                {!isTypingDone && (
                  <span className="inline-block h-4 w-2 animate-pulse bg-violet-400 align-middle" />
                )}
              </div>

              {/* Visual Novel NPC Speech Bubble */}
              {isTypingDone && latestTurn.npcDialogue && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-4 flex items-start gap-3 rounded-xl border border-violet-400/35 bg-violet-950/35 px-4 py-3"
                >
                  <MessageSquareQuote className="mt-0.5 h-5 w-5 shrink-0 text-violet-300" />
                  <div>
                    <p className="font-mono-rpg text-[11px] font-bold text-violet-300">
                      {latestTurn.npcPresent?.name ?? 'Giọng nói bí ẩn'}
                      {latestTurn.npcPresent?.role
                        ? ` • ${latestTurn.npcPresent.role}`
                        : ''}
                    </p>
                    <p className="mt-0.5 text-sm italic leading-relaxed text-white">
                      “{latestTurn.npcDialogue}”
                    </p>
                  </div>
                </motion.div>
              )}

              {!isTypingDone && (
                <p className="mt-3 text-right font-mono-rpg text-[10px] text-zinc-500">
                  Bấm vào khung truyện để hiện nhanh...
                </p>
              )}

              {/* Turn Loot / Clue Highlights */}
              {isTypingDone &&
                (latestTurn.itemsAdded.length > 0 ||
                  latestTurn.itemsRemoved.length > 0 ||
                  latestTurn.newClue) && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-4 flex flex-wrap gap-2 border-t border-white/10 pt-3.5"
                  >
                    {latestTurn.itemsAdded.map((item) => (
                      <span
                        key={`add-${item}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-950/35 px-2.5 py-1 text-xs font-medium text-emerald-200"
                      >
                        <PackagePlus className="h-3.5 w-3.5 text-emerald-400" />
                        Nhận: {item}
                      </span>
                    ))}
                    {latestTurn.itemsRemoved.map((item) => (
                      <span
                        key={`rem-${item}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-950/35 px-2.5 py-1 text-xs font-medium text-rose-200"
                      >
                        <PackageMinus className="h-3.5 w-3.5 text-rose-400" />
                        Đã dùng/mất: {item}
                      </span>
                    ))}
                    {latestTurn.newClue && (
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-violet-500/35 bg-violet-950/40 px-2.5 py-1 text-xs font-medium text-violet-200">
                        <Search className="h-3.5 w-3.5 text-violet-400" />
                        Manh mối mới: {latestTurn.newClue}
                      </span>
                    )}
                  </motion.div>
                )}
            </div>

            {/* 15s Panic Timer Bar during DANGER mood */}
            {isPanicActive && (
              <div className="rounded-xl border border-rose-500/50 bg-rose-950/40 px-4 py-2.5 backdrop-blur-md">
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 font-mono-rpg font-bold text-rose-300">
                    <Timer className="h-3.5 w-3.5 animate-pulse" />
                    NGUY HIỂM CẬN KỀ — PHẢN ỨNG NGAY!
                  </span>
                  <span className="font-mono-rpg font-bold text-white">
                    {panicSeconds}s
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-900">
                  <div
                    style={{ width: `${(panicSeconds / 15) * 100}%` }}
                    className="h-full bg-gradient-to-r from-rose-600 to-amber-400 transition-all duration-1000 linear"
                  />
                </div>
              </div>
            )}

            {/* Loading Indicator when waiting for Gemini */}
            {isSubmittingAction && !isDiceAnimating && (
              <div className="flex items-center justify-center gap-2.5 rounded-xl border border-violet-500/30 bg-violet-950/30 py-3.5 text-xs font-medium text-violet-200 backdrop-blur-md">
                <Loader2 className="h-4 w-4 animate-spin text-violet-400" />
                <span>AI Game Master đang dệt nên diễn biến tiếp theo...</span>
              </div>
            )}

            {/* Choices & Custom Action */}
            {!session.isCompleted && (
              <ChoiceCards
                choices={latestTurn.choices}
                inventory={session.inventory}
                difficulty={session.difficulty}
                sanity={session.sanity}
                threatLevel={session.threatLevel}
                turnNumber={session.turn}
                disabled={isSubmittingAction}
                onSelect={handleChoiceSelect}
              />
            )}
          </main>

          {/* Right Status Sidebar */}
          <div className="lg:col-span-4">
            <div className="lg:sticky lg:top-6">
              <StatusSidebar session={session} latestTurn={latestTurn} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
