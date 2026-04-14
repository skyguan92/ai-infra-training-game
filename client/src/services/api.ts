import type {
  PlayerState,
  MissionScript,
  MissionScore,
  DialogResponse,
  ProposalConfig,
  ProposalEstimate,
  ProposalReview,
  MissionOutcome,
} from '@shared/types';

const BASE = '';  // Vite proxy handles /api -> localhost:3001

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

export const api = {
  // Game
  createPlayer: (name: string) =>
    request<PlayerState>('/api/game/players', {
      method: 'POST',
      body: JSON.stringify({ name }),
    }),

  getPlayer: (id: string) =>
    request<PlayerState>(`/api/game/players/${id}`),

  getMissions: (playerId: string) =>
    request<MissionScript[]>(`/api/game/players/${playerId}/missions`),

  startMission: (playerId: string, missionId: string) =>
    request<PlayerState>(`/api/game/players/${playerId}/missions/${missionId}/start`, {
      method: 'POST',
    }),

  advancePhase: (playerId: string) =>
    request<PlayerState>(`/api/game/players/${playerId}/advance-phase`, {
      method: 'POST',
    }),

  completeMission: (playerId: string, missionId: string, score: MissionScore, knowledgeNodes: string[]) =>
    request<PlayerState>(`/api/game/players/${playerId}/missions/${missionId}/complete`, {
      method: 'POST',
      body: JSON.stringify({ score, knowledgeNodes }),
    }),

  // Dialog
  chatNPC: (npcRole: string, playerMessage: string, missionId: string | null) =>
    request<DialogResponse>('/api/dialog/chat', {
      method: 'POST',
      body: JSON.stringify({ npcRole, playerMessage, missionId }),
    }),

  /**
   * Streaming NPC chat via SSE. Calls onToken for each content chunk,
   * onRefs when doc references arrive, onSuggestions for follow-ups, and onDone at the end.
   */
  chatNPCStream: async (
    npcRole: string,
    playerMessage: string,
    missionId: string | null,
    callbacks: {
      onToken: (token: string) => void;
      onRefs?: (refs: string[]) => void;
      onSuggestions?: (suggestions: string[]) => void;
      onDone: () => void;
      onError?: (err: string) => void;
    },
  ) => {
    const res = await fetch('/api/dialog/chat/stream', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ npcRole, playerMessage, missionId }),
    });

    if (!res.ok || !res.body) {
      callbacks.onError?.(`API error: ${res.status}`);
      callbacks.onDone();
      return;
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;
        try {
          const event = JSON.parse(line.slice(6));
          if (event.type === 'token') callbacks.onToken(event.data);
          else if (event.type === 'refs') callbacks.onRefs?.(JSON.parse(event.data));
          else if (event.type === 'suggestions') callbacks.onSuggestions?.(JSON.parse(event.data));
          else if (event.type === 'done') callbacks.onDone();
          else if (event.type === 'error') callbacks.onError?.(event.data);
        } catch { /* skip malformed events */ }
      }
    }
  },

  // Research
  research: (query: string, playerId: string, missionId: string | null) =>
    request<{ summary: string; sources: { title: string; url: string; snippet: string }[]; timestamp: number }>(
      '/api/research/search',
      {
        method: 'POST',
        body: JSON.stringify({ query, playerId, missionId }),
      },
    ),

  // Solution
  estimateSolution: (proposal: ProposalConfig) =>
    request<ProposalEstimate>('/api/solution/estimate', {
      method: 'POST',
      body: JSON.stringify(proposal),
    }),

  reviewSolution: (
    missionId: string,
    proposal: ProposalConfig,
    consultedNpcRoles: string[],
    researchQueries: string[],
  ) =>
    request<{
      estimate: ProposalEstimate;
      technicalFit: number;
      costReasoning: number;
      review: ProposalReview;
    }>('/api/solution/review', {
      method: 'POST',
      body: JSON.stringify({ missionId, proposal, consultedNpcRoles, researchQueries }),
    }),

  // Meeting
  startMeeting: (missionId: string, proposalSummary: string) =>
    request<{ message: string }>('/api/meeting/start', {
      method: 'POST',
      body: JSON.stringify({ missionId, proposalSummary }),
    }),

  meetingRespond: (missionId: string, playerResponse: string) =>
    request<{ message: string }>('/api/meeting/respond', {
      method: 'POST',
      body: JSON.stringify({ missionId, playerResponse }),
    }),

  completeMeeting: (
    playerId: string,
    missionId: string,
    proposal: ProposalConfig,
    consultedNpcRoles: string[],
    directorReviewed: boolean,
  ) =>
    request<MissionOutcome & { player: PlayerState | null }>('/api/meeting/complete', {
      method: 'POST',
      body: JSON.stringify({
        playerId,
        missionId,
        proposal,
        consultedNpcRoles,
        directorReviewed,
      }),
    }),
};
