import { MoodType } from '../types/game';

export interface MoodTheme {
  label: string;
  borderGlow: string;
  ringAccent: string;
  badgeClass: string;
  fallbackGradient: string;
  ambientGlow: string;
}

export const MOOD_THEMES: Record<MoodType, MoodTheme> = {
  CALM: {
    label: 'Tĩnh lặng',
    borderGlow: 'border-sky-500/35 shadow-[0_0_30px_-10px_rgba(56,189,248,0.35)]',
    ringAccent: 'ring-sky-500/30',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-400/30',
    fallbackGradient: 'from-slate-950 via-sky-950/80 to-zinc-950',
    ambientGlow: 'bg-sky-500/10',
  },
  TENSE: {
    label: 'Căng thẳng',
    borderGlow:
      'border-amber-500/40 shadow-[0_0_35px_-10px_rgba(245,158,11,0.4)]',
    ringAccent: 'ring-amber-500/30',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
    fallbackGradient: 'from-zinc-950 via-amber-950/75 to-stone-950',
    ambientGlow: 'bg-amber-500/10',
  },
  DANGER: {
    label: 'Nguy hiểm',
    borderGlow:
      'border-rose-500/50 shadow-[0_0_40px_-8px_rgba(244,63,94,0.45)]',
    ringAccent: 'ring-rose-500/40',
    badgeClass: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
    fallbackGradient: 'from-zinc-950 via-rose-950/85 to-black',
    ambientGlow: 'bg-rose-500/15',
  },
  MYSTERY: {
    label: 'Bí ẩn',
    borderGlow:
      'border-violet-500/45 shadow-[0_0_38px_-10px_rgba(139,92,246,0.45)]',
    ringAccent: 'ring-violet-500/35',
    badgeClass: 'bg-violet-500/20 text-violet-300 border-violet-400/35',
    fallbackGradient: 'from-zinc-950 via-violet-950/80 to-indigo-950',
    ambientGlow: 'bg-violet-500/12',
  },
  VICTORY: {
    label: 'Khải hoàn',
    borderGlow:
      'border-emerald-500/45 shadow-[0_0_38px_-10px_rgba(16,185,129,0.45)]',
    ringAccent: 'ring-emerald-500/35',
    badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/35',
    fallbackGradient: 'from-zinc-950 via-emerald-950/80 to-teal-950',
    ambientGlow: 'bg-emerald-500/12',
  },
};

export function getMoodTheme(mood?: string): MoodTheme {
  if (mood && mood in MOOD_THEMES) {
    return MOOD_THEMES[mood as MoodType];
  }
  return MOOD_THEMES.MYSTERY;
}
