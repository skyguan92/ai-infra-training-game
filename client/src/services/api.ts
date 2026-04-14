import type {
  PlayerState,
  MissionScript,
  MissionScore,
  DialogResponse,
  ProposalConfig,
  ProposalEstimate,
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

  // Research
  research: (query: string, playerId: string, missionId: string | null) =>
    request<{ summary: string; sources: { title: string; url: string; snippet: string }[] }>(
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
};
