import { create } from 'zustand';
import { gameApi } from '../api/gameApi';
import {
  DiceRollResult,
  GameSession,
  RiskLevel,
  SaveSummary,
  StartGamePayload,
} from '../types/game';
import { sfx } from '../utils/soundEffects';

export type AppScreen = 'START' | 'GAME' | 'ENDING';

interface GameStoreState {
  screen: AppScreen;
  session: GameSession | null;
  saves: SaveSummary[];
  isLoadingSaves: boolean;
  isStarting: boolean;
  isSubmittingAction: boolean;
  isDiceAnimating: boolean;
  activeDiceResult: DiceRollResult | null;
  error: string | null;
  soundEnabled: boolean;

  fetchSaves: () => Promise<void>;
  startNewGame: (payload: StartGamePayload) => Promise<void>;
  loadSession: (sessionId: string) => Promise<void>;
  deleteSave: (sessionId: string) => Promise<void>;
  submitAction: (actionText: string, riskLevel: RiskLevel) => Promise<void>;
  resetToStart: () => void;
  toggleSound: () => void;
  clearError: () => void;
}

export const useGameStore = create<GameStoreState>((set, get) => ({
  screen: 'START',
  session: null,
  saves: [],
  isLoadingSaves: false,
  isStarting: false,
  isSubmittingAction: false,
  isDiceAnimating: false,
  activeDiceResult: null,
  error: null,
  soundEnabled: true,

  fetchSaves: async () => {
    set({ isLoadingSaves: true });
    try {
      const saves = await gameApi.getSaves();
      set({ saves, isLoadingSaves: false });
    } catch {
      set({ isLoadingSaves: false });
    }
  },

  startNewGame: async (payload) => {
    set({ isStarting: true, error: null, activeDiceResult: null });
    try {
      const { session } = await gameApi.startGame(payload);
      sfx.playClueFound();
      set({
        session,
        screen: session.isCompleted ? 'ENDING' : 'GAME',
        isStarting: false,
      });
    } catch (err) {
      set({
        isStarting: false,
        error:
          err instanceof Error
            ? err.message
            : 'Không thể khởi tạo phiên chơi mới.',
      });
    }
  },

  loadSession: async (sessionId) => {
    set({ isStarting: true, error: null, activeDiceResult: null });
    try {
      const session = await gameApi.getSession(sessionId);
      sfx.playClick();
      set({
        session,
        screen: session.isCompleted ? 'ENDING' : 'GAME',
        isStarting: false,
      });
    } catch (err) {
      set({
        isStarting: false,
        error:
          err instanceof Error ? err.message : 'Không thể tải bản lưu này.',
      });
    }
  },

  deleteSave: async (sessionId) => {
    try {
      await gameApi.deleteSave(sessionId);
      set((state) => ({
        saves: state.saves.filter((s) => s.id !== sessionId),
      }));
      sfx.playClick();
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : 'Không thể xóa bản lưu.',
      });
    }
  },

  submitAction: async (actionText, riskLevel) => {
    const { session, isSubmittingAction } = get();
    if (!session || isSubmittingAction) return;

    const needsDice = riskLevel !== 'LOW';
    set({
      isSubmittingAction: true,
      isDiceAnimating: needsDice,
      activeDiceResult: null,
      error: null,
    });

    if (needsDice) {
      sfx.playDiceRoll();
    } else {
      sfx.playClick();
    }

    const rollStartTime = Date.now();

    try {
      const result = await gameApi.takeAction(
        session.id,
        actionText,
        riskLevel,
      );

      // Ensure at least 800ms dice animation when D20 was rolled
      if (needsDice && result.diceResult) {
        const elapsed = Date.now() - rollStartTime;
        const remaining = Math.max(0, 800 - elapsed);
        if (remaining > 0) {
          await new Promise((resolve) => setTimeout(resolve, remaining));
        }

        const isSuccess =
          result.diceResult.outcome === 'SUCCESS' ||
          result.diceResult.outcome === 'CRITICAL_SUCCESS';
        const isCrit =
          result.diceResult.outcome === 'CRITICAL_SUCCESS' ||
          result.diceResult.outcome === 'CRITICAL_FAIL';
        sfx.playDiceOutcome(isSuccess, isCrit);

        set({
          isDiceAnimating: false,
          activeDiceResult: result.diceResult,
        });

        // Brief pause to let user appreciate the D20 result before narrative updates
        await new Promise((resolve) => setTimeout(resolve, 650));
      }

      if (
        result.currentTurn.hpChange < 0 ||
        result.currentTurn.sanityChange < -5
      ) {
        sfx.playDamageWarning();
      } else if (
        result.currentTurn.newClue ||
        result.currentTurn.itemsAdded.length > 0
      ) {
        sfx.playClueFound();
      }

      set({
        session: result.session,
        screen: result.session.isCompleted ? 'ENDING' : 'GAME',
        isSubmittingAction: false,
        isDiceAnimating: false,
        activeDiceResult: result.diceResult,
      });
    } catch (err) {
      set({
        isSubmittingAction: false,
        isDiceAnimating: false,
        error:
          err instanceof Error
            ? err.message
            : 'Không thể gửi hành động tới AI Game Master.',
      });
    }
  },

  resetToStart: () => {
    sfx.playClick();
    set({
      screen: 'START',
      session: null,
      activeDiceResult: null,
      isDiceAnimating: false,
      isSubmittingAction: false,
      error: null,
    });
    get().fetchSaves();
  },

  toggleSound: () => {
    const enabled = sfx.toggle();
    set({ soundEnabled: enabled });
  },

  clearError: () => set({ error: null }),
}));
