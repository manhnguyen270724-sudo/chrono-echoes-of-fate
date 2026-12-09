import {
  ActionResponse,
  GameSession,
  RiskLevel,
  RolledCharacter,
  SaveSummary,
  StartGamePayload,
  UseItemResponse,
  WorldId,
} from '../types/game';

const API_ORIGIN = (import.meta.env.VITE_API_URL as string | undefined)
  ?.trim()
  .replace(/\/$/, '');
const API_BASE = API_ORIGIN ? `${API_ORIGIN}/api/game` : '/api/game';

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let message = `Lỗi máy chủ (${res.status})`;
    try {
      const body = await res.json();
      if (Array.isArray(body?.message)) {
        message = body.message.join(', ');
      } else if (typeof body?.message === 'string') {
        message = body.message;
      }
    } catch {
      // ignore json parse error
    }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

export const gameApi = {
  async rollCharacter(world: WorldId): Promise<RolledCharacter> {
    const res = await fetch(`${API_BASE}/roll-character?world=${world}`);
    return handleResponse<RolledCharacter>(res);
  },

  async startGame(
    payload: StartGamePayload,
  ): Promise<{ sessionId: string; session: GameSession }> {
    const res = await fetch(`${API_BASE}/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleResponse<{ sessionId: string; session: GameSession }>(res);
  },

  async takeAction(
    sessionId: string,
    actionText: string,
    riskLevel: RiskLevel,
    requiredItem?: string | null,
  ): Promise<ActionResponse> {
    const res = await fetch(`${API_BASE}/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId,
        actionText,
        riskLevel,
        ...(requiredItem ? { requiredItem } : {}),
      }),
    });
    return handleResponse<ActionResponse>(res);
  },

  async useItem(sessionId: string, itemName: string): Promise<UseItemResponse> {
    const res = await fetch(
      `${API_BASE}/${encodeURIComponent(sessionId)}/use-item`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemName }),
      },
    );
    return handleResponse<UseItemResponse>(res);
  },

  async getSession(sessionId: string): Promise<GameSession> {
    const res = await fetch(`${API_BASE}/${encodeURIComponent(sessionId)}`);
    return handleResponse<GameSession>(res);
  },

  async getSaves(): Promise<SaveSummary[]> {
    const res = await fetch(`${API_BASE}/saves`);
    return handleResponse<SaveSummary[]>(res);
  },

  async deleteSave(sessionId: string): Promise<void> {
    const res = await fetch(`${API_BASE}/${encodeURIComponent(sessionId)}`, {
      method: 'DELETE',
    });
    await handleResponse<{ deleted: boolean }>(res);
  },
};
