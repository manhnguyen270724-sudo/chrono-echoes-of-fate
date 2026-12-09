import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  MapPin,
  UserCheck,
  UserMinus,
  UserX,
  Sparkles,
  RefreshCw,
} from 'lucide-react';
import { MoodType, NpcPresent, WorldId } from '../types/game';
import { getMoodTheme } from '../utils/moodTheme';

const WORLD_STYLE_SUFFIX: Record<WorldId, string> = {
  SCIFI:
    ', cyberpunk anime visual novel style, neon rain, cyan and magenta lighting, futuristic Saigon architecture, cinematic 4k, no text',
  SCHOOL:
    ', dark gothic anime visual novel style, eerie eclipse moonlight, vintage boarding school, atmospheric mist, cinematic 4k, no text',
};

function hashString(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i++) {
    h = (h * 31 + input.charCodeAt(i)) >>> 0;
  }
  return h % 10000;
}

interface StoryBannerProps {
  sessionId: string;
  world: WorldId;
  turnNumber: number;
  imagePrompt: string;
  location: string;
  currentAct: 1 | 2 | 3;
  mood: MoodType;
  npcPresent: NpcPresent | null;
  lowSanity?: boolean;
}

const ATTITUDE_CONFIG = {
  FRIENDLY: {
    label: 'Thân thiện',
    className: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/35',
    Icon: UserCheck,
  },
  NEUTRAL: {
    label: 'Trung lập',
    className: 'bg-zinc-500/25 text-zinc-200 border-zinc-400/30',
    Icon: UserMinus,
  },
  HOSTILE: {
    label: 'Thù địch',
    className: 'bg-rose-500/25 text-rose-300 border-rose-400/40',
    Icon: UserX,
  },
};

export function StoryBanner({
  sessionId,
  world,
  turnNumber,
  imagePrompt,
  location,
  currentAct,
  mood,
  npcPresent,
  lowSanity = false,
}: StoryBannerProps) {
  const moodTheme = getMoodTheme(mood);
  const [rerollOffset, setRerollOffset] = useState(0);

  useEffect(() => {
    setRerollOffset(0);
  }, [turnNumber, imagePrompt]);

  const styleSuffix = WORLD_STYLE_SUFFIX[world] ?? WORLD_STYLE_SUFFIX.SCIFI;
  const seed = sessionId.length + turnNumber * 17 + rerollOffset * 97;
  const imageUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(
    imagePrompt + styleSuffix,
  )}?width=1024&height=576&nologo=true&seed=${seed}`;

  const npcPortraitUrl = npcPresent
    ? `https://image.pollinations.ai/prompt/${encodeURIComponent(
        `anime visual novel character portrait headshot of ${npcPresent.name}, ${npcPresent.role}, ${
          world === 'SCIFI'
            ? 'cyberpunk futuristic outfit, neon rim lighting'
            : 'vintage dark boarding school uniform, moody moonlight'
        }, expressive face, high detail, no text`,
      )}?width=256&height=256&nologo=true&seed=${hashString(
        `${world}-${npcPresent.name}`,
      )}`
    : null;

  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const [portraitFailed, setPortraitFailed] = useState(false);

  useEffect(() => {
    setFailedUrl(null);
  }, [imageUrl]);

  useEffect(() => {
    setPortraitFailed(false);
  }, [npcPortraitUrl]);

  const isLoaded = loadedUrl === imageUrl;
  const isFailed = failedUrl === imageUrl;

  const npcStyle = npcPresent ? ATTITUDE_CONFIG[npcPresent.attitude] : null;
  const NpcIcon = npcStyle?.Icon;

  return (
    <div
      className={`relative aspect-video w-full overflow-hidden rounded-2xl border bg-zinc-950 transition-all duration-700 ${moodTheme.borderGlow} ${
        lowSanity ? 'ring-2 ring-fuchsia-500/40' : ''
      }`}
    >
      {/* Mood fallback gradient background */}
      <div
        className={`absolute inset-0 bg-gradient-to-br ${moodTheme.fallbackGradient}`}
      />

      {/* Loading shimmer while image fetches */}
      {!isLoaded && !isFailed && (
        <div className="animate-shimmer absolute inset-0 z-10 flex items-center justify-center">
          <div className="flex items-center gap-2 rounded-full border border-white/10 bg-black/55 px-3.5 py-1.5 text-xs text-zinc-300 backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5 animate-pulse text-violet-400" />
            <span>Đang vẽ phân cảnh...</span>
          </div>
        </div>
      )}

      {/* Dynamic scene image with crossfade + Ken Burns */}
      <AnimatePresence mode="wait">
        {!isFailed && (
          <motion.img
            key={imageUrl}
            src={imageUrl}
            alt={location}
            initial={{ opacity: 0 }}
            animate={{ opacity: isLoaded ? 1 : 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9, ease: 'easeOut' }}
            onLoad={() => setLoadedUrl(imageUrl)}
            onError={() => setFailedUrl(imageUrl)}
            className={`animate-ken-burns absolute inset-0 h-full w-full object-cover ${
              lowSanity ? 'contrast-125 saturate-75' : ''
            }`}
          />
        )}
      </AnimatePresence>

      {/* Low Sanity eerie vignette */}
      {lowSanity && (
        <div className="pointer-events-none absolute inset-0 z-20 shadow-[inset_0_0_90px_rgba(192,38,211,0.45)]" />
      )}

      {/* Cinematic vignette & bottom gradient */}
      <div className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-t from-[#09090b] via-[#09090b]/25 to-black/45" />

      {/* Top-Left: Act & Location */}
      <div className="absolute left-3.5 top-3.5 z-30 flex flex-wrap items-center gap-2">
        <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/65 px-3 py-1.5 text-xs font-medium text-zinc-100 backdrop-blur-md">
          <span className="font-mono-rpg font-bold text-violet-300">
            HỒI {currentAct}
          </span>
          <span className="text-zinc-500">•</span>
          <MapPin className="h-3.5 w-3.5 text-zinc-300" />
          <span className="max-w-[180px] truncate sm:max-w-[300px]">
            {location}
          </span>
        </div>

        <span
          className={`hidden rounded-full border px-2.5 py-1 font-mono-rpg text-[11px] font-medium backdrop-blur-md sm:inline-flex ${moodTheme.badgeClass}`}
        >
          {moodTheme.label}
        </span>
      </div>

      {/* Top-Right: NPC Visual Novel Portrait Card */}
      <AnimatePresence>
        {npcPresent && npcStyle && NpcIcon && (
          <motion.div
            initial={{ opacity: 0, x: 14, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 14, scale: 0.96 }}
            className="absolute right-3.5 top-3.5 z-30 flex max-w-[260px] items-center gap-2.5 rounded-xl border border-white/15 bg-black/75 p-2 pr-3 backdrop-blur-md shadow-xl"
          >
            {npcPortraitUrl && !portraitFailed && (
              <img
                src={npcPortraitUrl}
                alt={npcPresent.name}
                onError={() => setPortraitFailed(true)}
                className="h-11 w-11 shrink-0 rounded-lg border border-white/20 object-cover bg-zinc-900"
              />
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-xs font-semibold text-white">
                  {npcPresent.name}
                </span>
                <span
                  className={`inline-flex shrink-0 items-center gap-0.5 rounded-full border px-1.5 py-0.5 text-[9px] font-medium ${npcStyle.className}`}
                >
                  <NpcIcon className="h-2.5 w-2.5" />
                  {npcStyle.label}
                </span>
              </div>
              <p className="mt-0.5 truncate text-[11px] text-zinc-400">
                {npcPresent.role}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Bar: Turn Counter & Regenerate Scene Image Button */}
      <div className="absolute bottom-3 left-3.5 right-3.5 z-30 flex items-center justify-between gap-2">
        <span className="rounded-md border border-white/10 bg-black/65 px-2.5 py-1 font-mono-rpg text-[11px] text-zinc-300 backdrop-blur-md">
          LƯỢT {turnNumber} / 14
        </span>

        <button
          type="button"
          onClick={() => setRerollOffset((n) => n + 1)}
          title="Vẽ lại ảnh minh họa cho cảnh này"
          className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-black/65 px-2.5 py-1 text-[11px] text-zinc-300 backdrop-blur-md transition hover:border-white/30 hover:text-white cursor-pointer"
        >
          <RefreshCw className={`h-3 w-3 ${!isLoaded && !isFailed ? 'animate-spin' : ''}`} />
          <span className="hidden sm:inline">Vẽ lại ảnh</span>
        </button>
      </div>
    </div>
  );
}
