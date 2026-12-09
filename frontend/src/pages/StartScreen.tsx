import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Dices,
  Sparkles,
  Play,
  Trash2,
  Clock,
  Cpu,
  Moon,
  Shield,
  AlertTriangle,
  Package,
  Loader2,
  FolderOpen,
  Trophy,
  Lock,
  Skull,
  Flame,
  BookOpen,
} from 'lucide-react';
import { gameApi } from '../api/gameApi';
import { useGameStore } from '../store/useGameStore';
import { DifficultyMode, RolledCharacter, WorldId } from '../types/game';
import { AudioToggle } from '../components/AudioToggle';
import { HowToPlayModal } from '../components/HowToPlayModal';
import { sfx } from '../utils/soundEffects';

const WORLD_CARDS: {
  id: WorldId;
  title: string;
  subtitle: string;
  tagline: string;
  summary: string;
  accent: string;
  selectedBorder: string;
  imageUrl: string;
  Icon: typeof Cpu;
}[] = [
  {
    id: 'SCIFI',
    title: 'NEO-SAIGON 2099',
    subtitle: 'Sci-Fi Cyberpunk',
    tagline: 'Siêu AI Aegis • Mưa Neon • Lõi Ký Ức',
    summary:
      'Thành phố nổi bị siêu AI kiểm soát qua chip thần kinh. Bạn nắm giữ mảnh mã khóa đầu tiên quyết định số phận của cả Neo-Saigon.',
    accent: 'from-cyan-950/90 via-slate-950/80 to-zinc-950',
    selectedBorder:
      'border-cyan-400/70 shadow-[0_0_35px_-8px_rgba(34,211,238,0.45)]',
    imageUrl:
      'https://image.pollinations.ai/prompt/futuristic%20cyberpunk%20Neo-Saigon%202099%20floating%20city%20rainy%20neon%20skyline%20anime%20visual%20novel%20style%20cinematic%20lighting%20no%20text?width=800&height=450&nologo=true&seed=2099',
    Icon: Cpu,
  },
  {
    id: 'SCHOOL',
    title: 'HỌC VIỆN NHẬT THỰC',
    subtitle: 'Học đường Bí ẩn / Siêu nhiên',
    tagline: '00:00 Đêm • Tầng 4 Biến Mất • Vòng Lặp Thời Gian',
    summary:
      'Ngôi trường cổ kính trên đỉnh đồi nơi học sinh dần quên tên chính mình. Giải mã bí ẩn 10 năm trước để thoát khỏi kỳ Nhật thực.',
    accent: 'from-violet-950/90 via-indigo-950/80 to-zinc-950',
    selectedBorder:
      'border-violet-400/70 shadow-[0_0_35px_-8px_rgba(167,139,250,0.45)]',
    imageUrl:
      'https://image.pollinations.ai/prompt/mysterious%20gothic%20boarding%20school%20on%20hilltop%20under%20solar%20eclipse%20midnight%20mist%20anime%20visual%20novel%20style%20cinematic%20lighting%20no%20text?width=800&height=450&nologo=true&seed=1010',
    Icon: Moon,
  },
];

export function StartScreen() {
  const {
    saves,
    codex,
    isLoadingSaves,
    isStarting,
    error,
    fetchSaves,
    fetchCodex,
    startNewGame,
    loadSession,
    deleteSave,
    clearError,
  } = useGameStore();

  const [selectedWorld, setSelectedWorld] = useState<WorldId>('SCIFI');
  const [difficulty, setDifficulty] = useState<DifficultyMode>('NORMAL');
  const [playerName, setPlayerName] = useState('');
  const [character, setCharacter] = useState<RolledCharacter | null>(null);
  const [isRollingChar, setIsRollingChar] = useState(false);
  const [showRules, setShowRules] = useState(false);

  useEffect(() => {
    fetchSaves();
    fetchCodex();
  }, [fetchSaves, fetchCodex]);

  const handleRollCharacter = async (world: WorldId, playSound = true) => {
    setIsRollingChar(true);
    if (playSound) sfx.playDiceRoll();
    try {
      const rolled = await gameApi.rollCharacter(world);
      setCharacter(rolled);
    } catch {
      // ignore if backend not started yet
    } finally {
      setIsRollingChar(false);
    }
  };

  useEffect(() => {
    handleRollCharacter(selectedWorld, false);
  }, [selectedWorld]);

  const handleSelectWorld = (world: WorldId) => {
    if (world === selectedWorld) return;
    sfx.playClick();
    setSelectedWorld(world);
  };

  const handleStart = async () => {
    if (!playerName.trim() || !character) return;
    sfx.playClick();
    await startNewGame({
      playerName: playerName.trim(),
      world: selectedWorld,
      difficulty,
      characterClass: character.characterClass,
      classDescription: character.classDescription,
      startingItem: character.startingItem,
      perk: character.perk,
      flaw: character.flaw,
    });
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#09090b] text-zinc-100">
      <HowToPlayModal isOpen={showRules} onClose={() => setShowRules(false)} />
      {/* Ambient Background Glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-violet-600/15 blur-[120px]" />
        <div className="absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-cyan-500/12 blur-[120px]" />
      </div>

      <div className="relative z-10 mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-10">
        {/* Top Bar */}
        <header className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-violet-400/30 bg-violet-500/15 text-violet-300">
              <Sparkles className="h-4 w-4" />
            </div>
            <span className="font-display text-sm font-bold tracking-[0.2em] text-zinc-200">
              CHRONO
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                sfx.playClick();
                setShowRules(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/35 bg-violet-500/15 px-3 py-1.5 text-xs font-medium text-violet-200 backdrop-blur-md transition hover:border-violet-400/70 hover:bg-violet-500/25 cursor-pointer"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Luật chơi</span>
            </button>
            <AudioToggle />
          </div>
        </header>

        {/* Hero Title */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-10 text-center"
        >
          <p className="font-mono-rpg text-xs uppercase tracking-[0.3em] text-violet-400">
            AI Visual Novel RPG • D20 + QTE + Đảo Chiều
          </p>
          <h1 className="font-display mt-2 bg-gradient-to-r from-white via-violet-200 to-cyan-200 bg-clip-text text-4xl font-extrabold tracking-wide text-transparent sm:text-5xl lg:text-6xl">
            CHRONO: ECHOES OF FATE
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-zinc-400 sm:text-base">
            Chọn một thế giới, gieo xúc xắc định mệnh, vượt qua thử thách kỹ
            năng và chinh phục đủ 8 kết cục cùng AI Game Master.
          </p>
        </motion.div>

        {/* Error Alert */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-rose-500/40 bg-rose-950/50 px-4 py-3 text-sm text-rose-200 backdrop-blur-md"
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

        {/* Step 1: World Selection */}
        <section className="mb-8">
          <div className="mb-3 flex items-center gap-2">
            <span className="font-mono-rpg rounded bg-violet-500/20 px-2 py-0.5 text-xs font-bold text-violet-300">
              01
            </span>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-300">
              Chọn Thế Giới
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {WORLD_CARDS.map((world) => {
              const isSelected = selectedWorld === world.id;
              const Icon = world.Icon;
              return (
                <motion.button
                  key={world.id}
                  type="button"
                  whileHover={{ y: -3 }}
                  whileTap={{ scale: 0.99 }}
                  onClick={() => handleSelectWorld(world.id)}
                  className={`group relative overflow-hidden rounded-2xl border text-left transition-all duration-300 cursor-pointer ${
                    isSelected
                      ? world.selectedBorder
                      : 'border-white/10 hover:border-white/25'
                  }`}
                >
                  <div
                    className={`relative h-56 w-full bg-gradient-to-br sm:h-60 ${world.accent}`}
                  >
                    <img
                      src={world.imageUrl}
                      alt={world.title}
                      loading="lazy"
                      className="h-full w-full object-cover opacity-55 transition duration-700 group-hover:scale-105 group-hover:opacity-70"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#09090b] via-[#09090b]/60 to-transparent" />

                    <div className="absolute inset-x-0 bottom-0 p-5">
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/60 px-2.5 py-1 text-[11px] font-medium text-zinc-200 backdrop-blur-md">
                          <Icon className="h-3.5 w-3.5 text-violet-300" />
                          {world.subtitle}
                        </span>
                        {isSelected && (
                          <span className="rounded-full bg-white px-2.5 py-0.5 font-mono-rpg text-[10px] font-bold text-zinc-950">
                            ĐANG CHỌN
                          </span>
                        )}
                      </div>

                      <h3 className="font-display text-xl font-bold text-white sm:text-2xl">
                        {world.title}
                      </h3>
                      <p className="mt-1 font-mono-rpg text-[11px] text-violet-300/90">
                        {world.tagline}
                      </p>
                      <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-zinc-300">
                        {world.summary}
                      </p>
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </div>
        </section>

        {/* Step 2: Character Setup + Saves */}
        <div className="mb-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Character Creator */}
          <section className="rounded-2xl border border-white/10 bg-zinc-900/70 p-5 backdrop-blur-md lg:col-span-7">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono-rpg rounded bg-violet-500/20 px-2 py-0.5 text-xs font-bold text-violet-300">
                  02
                </span>
                <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-300">
                  Khởi Tạo Nhân Vật
                </h2>
              </div>

              <button
                type="button"
                disabled={isRollingChar}
                onClick={() => handleRollCharacter(selectedWorld, true)}
                className="inline-flex items-center gap-2 rounded-xl border border-violet-400/40 bg-violet-500/15 px-3.5 py-2 text-xs font-semibold text-violet-200 transition hover:border-violet-400/80 hover:bg-violet-500/25 disabled:opacity-50 cursor-pointer"
              >
                <Dices
                  className={`h-4 w-4 ${isRollingChar ? 'animate-spin' : ''}`}
                />
                <span>Gieo xúc xắc định mệnh</span>
              </button>
            </div>

            {/* Name + Difficulty Row */}
            <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-12">
              <div className="sm:col-span-7">
                <label
                  htmlFor="playerName"
                  className="mb-1.5 block text-xs font-medium text-zinc-400"
                >
                  Tên nhân vật của bạn
                </label>
                <input
                  id="playerName"
                  type="text"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  maxLength={40}
                  placeholder={
                    selectedWorld === 'SCIFI'
                      ? 'Ví dụ: Minh-X, Kai, Linh...'
                      : 'Ví dụ: An, Hoàng, Thảo...'
                  }
                  className="w-full rounded-xl border border-white/10 bg-zinc-950/80 px-4 py-2.5 text-sm text-white placeholder-zinc-500 transition focus:border-violet-400/60 focus:outline-none"
                />
              </div>

              <div className="sm:col-span-5">
                <span className="mb-1.5 block text-xs font-medium text-zinc-400">
                  Chế độ chơi
                </span>
                <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-white/10 bg-zinc-950/80 p-1">
                  <button
                    type="button"
                    onClick={() => {
                      sfx.playClick();
                      setDifficulty('NORMAL');
                    }}
                    className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-semibold transition cursor-pointer ${
                      difficulty === 'NORMAL'
                        ? 'bg-zinc-800 text-white'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <Shield className="h-3.5 w-3.5 text-emerald-400" />
                    Thường
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sfx.playClick();
                      setDifficulty('NIGHTMARE');
                    }}
                    className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-semibold transition cursor-pointer ${
                      difficulty === 'NIGHTMARE'
                        ? 'bg-rose-600/30 text-rose-200 ring-1 ring-rose-500/50'
                        : 'text-zinc-400 hover:text-rose-200'
                    }`}
                  >
                    <Flame className="h-3.5 w-3.5 text-rose-400" />
                    Ác Mộng
                  </button>
                </div>
              </div>
            </div>

            {difficulty === 'NIGHTMARE' && (
              <p className="mb-4 flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-950/30 px-3 py-2 text-[11px] text-rose-200">
                <Skull className="h-3.5 w-3.5 shrink-0 text-rose-400" />
                Chế độ Ác Mộng: Khởi đầu 75 HP / 75 Sanity, chỉ có 1 điểm Đảo
                Chiều, D20 cần ≥ 12 để thành công!
              </p>
            )}

            {/* Rolled Character Card */}
            {character ? (
              <motion.div
                key={`${character.characterClass}-${character.perk}-${character.flaw}`}
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="space-y-3 rounded-xl border border-white/10 bg-zinc-950/70 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <span className="font-mono-rpg text-[10px] uppercase tracking-widest text-zinc-500">
                      Xuất thân (Class)
                    </span>
                    <h3 className="text-base font-bold text-white">
                      {character.characterClass}
                    </h3>
                    <p className="mt-0.5 text-xs text-zinc-400">
                      {character.classDescription}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/30 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-200">
                    <Package className="h-3.5 w-3.5" />
                    {character.startingItem}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2.5 pt-1 sm:grid-cols-2">
                  <div className="rounded-lg border border-emerald-500/25 bg-emerald-950/20 p-2.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300">
                      <Shield className="h-3.5 w-3.5" />
                      Nội tại (Perk)
                    </div>
                    <p className="mt-1 text-xs text-emerald-100">
                      {character.perk}
                    </p>
                  </div>

                  <div className="rounded-lg border border-rose-500/25 bg-rose-950/20 p-2.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-rose-300">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Điểm yếu (Flaw)
                    </div>
                    <p className="mt-1 text-xs text-rose-100">
                      {character.flaw}
                    </p>
                  </div>
                </div>
              </motion.div>
            ) : (
              <div className="rounded-xl border border-white/10 bg-zinc-950/60 p-6 text-center text-xs text-zinc-500">
                Đang kết nối Backend để gieo nhân vật...
              </div>
            )}

            {/* Start CTA */}
            <button
              type="button"
              disabled={isStarting || !playerName.trim() || !character}
              onClick={handleStart}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-violet-900/30 transition hover:from-violet-500 hover:to-indigo-500 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
            >
              {isStarting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>AI Game Master đang kiến tạo thế giới...</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 fill-current" />
                  <span>Bắt Đầu Hành Trình</span>
                </>
              )}
            </button>
          </section>

          {/* Saved Games List */}
          <section className="flex flex-col rounded-2xl border border-white/10 bg-zinc-900/70 p-5 backdrop-blur-md lg:col-span-5">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FolderOpen className="h-4 w-4 text-violet-400" />
                <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-300">
                  Bản Lưu Gần Đây
                </h2>
              </div>
              <span className="font-mono-rpg text-xs text-zinc-500">
                {saves.length} bản lưu
              </span>
            </div>

            <div className="max-h-[340px] flex-1 space-y-2.5 overflow-y-auto pr-1">
              {isLoadingSaves ? (
                <div className="flex items-center justify-center py-12 text-xs text-zinc-500">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Đang tải danh sách bản lưu...
                </div>
              ) : saves.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-white/10 py-12 text-center">
                  <Clock className="mb-2 h-6 w-6 text-zinc-600" />
                  <p className="text-xs text-zinc-500">
                    Chưa có hành trình nào được lưu.
                  </p>
                </div>
              ) : (
                saves.map((save) => (
                  <div
                    key={save.id}
                    className="group flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-zinc-950/70 p-3 transition hover:border-violet-400/40"
                  >
                    <button
                      type="button"
                      disabled={isStarting}
                      onClick={() => loadSession(save.id)}
                      className="min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-sm font-semibold text-white group-hover:text-violet-300">
                          {save.playerName}
                        </span>
                        {save.difficulty === 'NIGHTMARE' && (
                          <span className="rounded bg-rose-500/20 px-1.5 py-0.5 font-mono-rpg text-[9px] font-bold text-rose-300">
                            ÁC MỘNG
                          </span>
                        )}
                        {save.isCompleted && (
                          <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 font-mono-rpg text-[10px] font-bold text-emerald-300">
                            {save.endingType}
                          </span>
                        )}
                      </div>
                      <p className="truncate text-xs text-zinc-400">
                        {save.worldTitle} • {save.characterClass}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 font-mono-rpg text-[10px] text-zinc-500">
                        <span>Hồi {save.currentAct}</span>
                        <span>•</span>
                        <span>Lượt {save.turn}</span>
                        <span>•</span>
                        <span className="text-rose-400">HP {save.hp}</span>
                        <span className="text-violet-400">
                          SAN {save.sanity}
                        </span>
                      </div>
                    </button>

                    <button
                      type="button"
                      title="Xóa bản lưu"
                      onClick={() => deleteSave(save.id)}
                      className="rounded-lg p-2 text-zinc-500 transition hover:bg-rose-500/15 hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>

        {/* Step 3: Ending Codex (0/8) */}
        {codex && (
          <section className="rounded-2xl border border-white/10 bg-zinc-900/70 p-5 backdrop-blur-md">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Trophy className="h-4 w-4 text-amber-400" />
                <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-300">
                  Bộ Sưu Tập Kết Cục (Ending Codex)
                </h2>
              </div>
              <span className="rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-0.5 font-mono-rpg text-xs font-bold text-amber-300">
                {codex.unlockedCount} / {codex.totalCount} Đã Mở Khóa
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {codex.entries.map((entry) => (
                <div
                  key={`${entry.world}-${entry.endingType}`}
                  className={`rounded-xl border p-3 transition ${
                    entry.unlocked
                      ? 'border-amber-400/45 bg-amber-950/20'
                      : 'border-white/5 bg-zinc-950/60 opacity-65'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-rpg text-[10px] font-bold uppercase text-zinc-400">
                      {entry.world === 'SCIFI' ? 'Neo-Saigon' : 'Nhật Thực'} •{' '}
                      {entry.endingType}
                    </span>
                    {entry.unlocked ? (
                      <Trophy className="h-3.5 w-3.5 text-amber-400" />
                    ) : (
                      <Lock className="h-3.5 w-3.5 text-zinc-600" />
                    )}
                  </div>
                  <p className="mt-1 text-xs font-bold text-white">
                    {entry.unlocked ? entry.title : '??? (Chưa mở khóa)'}
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-[11px] text-zinc-400">
                    {entry.unlocked
                      ? entry.condition
                      : 'Hoàn thành nhánh cốt truyện tương ứng để mở khóa.'}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
