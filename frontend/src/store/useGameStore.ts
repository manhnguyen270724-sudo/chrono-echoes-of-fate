import { create } from 'zustand';
import { gameApi } from '../api/gameApi';
import {
  CodexResponse,
  DiceRollResult,
  GameSession,
  RiskLevel,
  SaveSummary,
  StartGamePayload,
} from '../types/game';
import { sfx } from '../utils/soundEffects';
import { voiceNarrator } from '../utils/voiceNarrator';

export type AppScreen = 'START' | 'GAME' | 'ENDING';

interface GameStoreState {
  screen: AppScreen;
  session: GameSession | null;
  saves: SaveSummary[];
  codex: CodexResponse | null;
  isLoadingSaves: boolean;
  isStarting: boolean;
  isSubmittingAction: boolean;
  isUsingItem: boolean;
  isDiceAnimating: boolean;
  activeDiceResult: DiceRollResult | null;
  itemToast: string | null;
  error: string | null;
  soundEnabled: boolean;
  autoReadEnabled: boolean;

  fetchSaves: () => Promise<void>;
  fetchCodex: () => Promise<void>;
  startNewGame: (payload: StartGamePayload) => Promise<void>;
  loadSession: (sessionId: string) => Promise<void>;
  deleteSave: (sessionId: string) => Promise<void>;
  submitAction: (
    actionText: string,
    riskLevel: RiskLevel,
    options?: {
      requiredItem?: string | null;
      skillBonus?: number;
      skillLabel?: string | null;
    },
  ) => Promise<void>;
  triggerEchoReroll: () => Promise<void>;
  useConsumableItem: (itemName: string) => Promise<void>;
  resetToStart: () => void;
  toggleSound: () => void;
  toggleAutoRead: () => void;
  clearError: () => void;
  clearItemToast: () => void;
}

export const useGameStore = create<GameStoreState>((set, get) => ({
  screen: 'START',
  session: null,
  saves: [],
  codex: null,
  isLoadingSaves: false,
  isStarting: false,
  isSubmittingAction: false,
  isUsingItem: false,
  isDiceAnimating: false,
  activeDiceResult: null,
  itemToast: null,
  error: null,
  soundEnabled: true,
  autoReadEnabled: false,

  fetchSaves: async () => {
    set({ isLoadingSaves: true });
    try {
      const saves = await gameApi.getSaves();
      set({ saves, isLoadingSaves: false });
    } catch {
      set({ isLoadingSaves: false });
    }
  },

  fetchCodex: async () => {
    try {
      const codex = await gameApi.getCodex();
      set({ codex });
    } catch {
      // ignore
    }
  },

  startNewGame: async (payload) => {
    voiceNarrator.stop();
    set({ isStarting: true, error: null, activeDiceResult: null, itemToast: null });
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
    voiceNarrator.stop();
    set({ isStarting: true, error: null, activeDiceResult: null, itemToast: null });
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

  submitAction: async (actionText, riskLevel, options) => {
    const { session, isSubmittingAction } = get();
    if (!session || isSubmittingAction) return;

    voiceNarrator.stop();
    const needsDice = riskLevel !== 'LOW';
    set({
      isSubmittingAction: true,
      isDiceAnimating: needsDice,
      activeDiceResult: null,
      itemToast: null,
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
        options,
      );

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

  triggerEchoReroll: async () => {
    const { session, isSubmittingAction } = get();
    if (!session || isSubmittingAction || !session.canEchoReroll) return;

    voiceNarrator.stop();
    set({
      isSubmittingAction: true,
      isDiceAnimating: true,
      activeDiceResult: null,
      itemToast: '⏳ Đang Đảo Chiều Thời Gian (-1 Echo, -10 Sanity, +2 D20)...',
      error: null,
    });
    sfx.playDiceRoll();

    const rollStartTime = Date.now();
    try {
      const result = await gameApi.echoReroll(session.id);

      if (result.diceResult) {
        const remaining = Math.max(0, 800 - (Date.now() - rollStartTime));
        if (remaining > 0) {
          await new Promise((resolve) => setTimeout(resolve, remaining));
        }
        const isSuccess =
          result.diceResult.outcome === 'SUCCESS' ||
          result.diceResult.outcome === 'CRITICAL_SUCCESS';
        sfx.playDiceOutcome(isSuccess, result.diceResult.outcome === 'CRITICAL_SUCCESS');
        set({ isDiceAnimating: false, activeDiceResult: result.diceResult });
        await new Promise((resolve) => setTimeout(resolve, 650));
      }

      set({
        session: result.session,
        screen: result.session.isCompleted ? 'ENDING' : 'GAME',
        isSubmittingAction: false,
        isDiceAnimating: false,
        activeDiceResult: result.diceResult,
        itemToast: '⏳ Đảo Chiều thành công! Định mệnh vừa được viết lại.',
      });
    } catch (err) {
      set({
        isSubmittingAction: false,
        isDiceAnimating: false,
        error:
          err instanceof Error ? err.message : 'Không thể Đảo Chiều lượt này.',
      });
    }
  },

  useConsumableItem: async (itemName) => {
    const { session, isUsingItem, isSubmittingAction } = get();
    if (!session || isUsingItem || isSubmittingAction) return;

    set({ isUsingItem: true, error: null });
    try {
      const res = await gameApi.useItem(session.id, itemName);
      sfx.playClueFound();
      set({
        session: res.session,
        itemToast: res.message,
        isUsingItem: false,
      });
    } catch (err) {
      set({
        isUsingItem: false,
        error:
          err instanceof Error ? err.message : 'Không thể sử dụng vật phẩm này.',
      });
    }
  },

  resetToStart: () => {
    voiceNarrator.stop();
    sfx.playClick();
    set({
      screen: 'START',
      session: null,
      activeDiceResult: null,
      isDiceAnimating: false,
      isSubmittingAction: false,
      itemToast: null,
      error: null,
    });
    get().fetchSaves();
    get().fetchCodex();
  },

  toggleSound: () => {
    const enabled = sfx.toggle();
    set({ soundEnabled: enabled });
  },

  toggleAutoRead: () => {
    const next = !get().autoReadEnabled;
    if (!next) voiceNarrator.stop();
    sfx.playClick();
    set({ autoReadEnabled: next });
  },

  clearError: () => set({ error: null }),
  clearItemToast: () => set({ itemToast: null }),
}));
