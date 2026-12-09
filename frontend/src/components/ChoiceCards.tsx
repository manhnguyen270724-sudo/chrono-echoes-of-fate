import { FormEvent, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Send,
  Dices,
  ShieldCheck,
  Flame,
  Package,
  Sparkles,
  KeyRound,
} from 'lucide-react';
import { ChoiceRiskLevel, GameChoice, RiskLevel } from '../types/game';

interface ChoiceCardsProps {
  choices: GameChoice[];
  inventory: string[];
  disabled: boolean;
  onSelect: (
    actionText: string,
    riskLevel: RiskLevel,
    requiredItem?: string | null,
  ) => void;
}

const RISK_STYLES: Record<
  ChoiceRiskLevel,
  {
    border: string;
    badge: string;
    label: string;
    Icon: typeof ShieldCheck;
  }
> = {
  LOW: {
    border:
      'border-emerald-500/30 hover:border-emerald-400/70 hover:bg-emerald-950/25',
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
    label: 'An toàn (+Áp lực)',
    Icon: ShieldCheck,
  },
  MEDIUM: {
    border:
      'border-amber-500/35 hover:border-amber-400/75 hover:bg-amber-950/25',
    badge: 'bg-amber-500/15 text-amber-300 border-amber-400/35',
    label: 'Rủi ro • D20',
    Icon: Dices,
  },
  HIGH: {
    border: 'border-rose-500/40 hover:border-rose-400/80 hover:bg-rose-950/30',
    badge: 'bg-rose-500/20 text-rose-300 border-rose-400/40',
    label: 'Nguy hiểm • D20',
    Icon: Flame,
  },
};

export function ChoiceCards({
  choices,
  inventory,
  disabled,
  onSelect,
}: ChoiceCardsProps) {
  const [customAction, setCustomAction] = useState('');

  const inventoryLower = new Set(inventory.map((i) => i.trim().toLowerCase()));

  const handleCustomSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = customAction.trim();
    if (!trimmed || disabled) return;
    setCustomAction('');
    onSelect(trimmed, 'CUSTOM', null);
  };

  return (
    <div className="space-y-4">
      {/* Suggested Choices Grid */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {choices.map((choice, idx) => {
          const style = RISK_STYLES[choice.riskLevel];
          const Icon = style.Icon;
          const hasItem =
            Boolean(choice.requiredItem) &&
            inventoryLower.has(choice.requiredItem!.trim().toLowerCase());

          return (
            <motion.button
              key={choice.id}
              type="button"
              disabled={disabled}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.06, duration: 0.25 }}
              whileHover={disabled ? undefined : { y: -2 }}
              whileTap={disabled ? undefined : { scale: 0.99 }}
              onClick={() =>
                onSelect(choice.text, choice.riskLevel, choice.requiredItem)
              }
              className={`group flex flex-col justify-between gap-2.5 rounded-xl border bg-zinc-900/75 p-3.5 text-left backdrop-blur-md transition disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer ${
                choice.isSecret
                  ? 'border-amber-400/60 bg-amber-950/20 shadow-[0_0_25px_-8px_rgba(251,191,36,0.45)] hover:border-amber-300'
                  : style.border
              }`}
            >
              <div className="flex items-start gap-2.5">
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border font-mono-rpg text-xs font-bold ${
                    choice.isSecret
                      ? 'border-amber-400/60 bg-amber-500/20 text-amber-200'
                      : 'border-white/15 bg-zinc-950 text-zinc-200 group-hover:border-white/30'
                  }`}
                >
                  {choice.id}
                </span>
                <p className="text-sm leading-snug text-zinc-100">
                  {choice.text}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  {choice.isSecret && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/50 bg-amber-500/20 px-2 py-0.5 font-mono-rpg text-[10px] font-bold text-amber-200">
                      <KeyRound className="h-2.5 w-2.5" />
                      BÍ MẬT
                    </span>
                  )}
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono-rpg text-[10px] font-semibold ${style.badge}`}
                  >
                    <Icon className="h-3 w-3" />
                    {style.label}
                  </span>
                </div>

                {choice.requiredItem && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                      hasItem
                        ? 'border-cyan-400/40 bg-cyan-500/15 text-cyan-200'
                        : 'border-zinc-700 bg-zinc-800/70 text-zinc-400'
                    }`}
                  >
                    <Package className="h-2.5 w-2.5" />
                    {choice.requiredItem}
                    {hasItem ? ' (+3 D20)' : ''}
                  </span>
                )}
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Custom Action Input */}
      <form
        onSubmit={handleCustomSubmit}
        className="flex flex-col gap-2 rounded-xl border border-white/10 bg-zinc-900/70 p-3 backdrop-blur-md sm:flex-row sm:items-center"
      >
        <div className="flex flex-1 items-center gap-2.5">
          <Sparkles className="h-4 w-4 shrink-0 text-violet-400" />
          <input
            type="text"
            value={customAction}
            onChange={(e) => setCustomAction(e.target.value)}
            disabled={disabled}
            maxLength={300}
            placeholder="Hoặc tự nhập hành động bất kỳ (sẽ tung xúc xắc D20)..."
            className="w-full bg-transparent text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none disabled:opacity-50"
          />
        </div>
        <button
          type="submit"
          disabled={disabled || !customAction.trim()}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-violet-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
        >
          <Send className="h-3.5 w-3.5" />
          <span>Thực hiện</span>
        </button>
      </form>
    </div>
  );
}
