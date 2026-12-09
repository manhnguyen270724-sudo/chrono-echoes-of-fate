import { Volume2, VolumeX } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';

export function AudioToggle() {
  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const toggleSound = useGameStore((s) => s.toggleSound);

  return (
    <button
      type="button"
      onClick={toggleSound}
      title={soundEnabled ? 'Tắt âm thanh SFX' : 'Bật âm thanh SFX'}
      className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-zinc-900/75 px-3 py-1.5 text-xs font-medium text-zinc-300 backdrop-blur-md transition hover:border-white/25 hover:bg-zinc-800/80 hover:text-white cursor-pointer"
    >
      {soundEnabled ? (
        <>
          <Volume2 className="h-3.5 w-3.5 text-violet-400" />
          <span className="hidden sm:inline">SFX: Bật</span>
        </>
      ) : (
        <>
          <VolumeX className="h-3.5 w-3.5 text-zinc-500" />
          <span className="hidden sm:inline">SFX: Tắt</span>
        </>
      )}
    </button>
  );
}
