import { Router } from 'express';
import type { LLMAdapter } from '../services/llm-adapter.js';
import type { LLMMessage } from '../types.js';
import type { ProposalConfig } from '../types.js';
import type { GameEngine } from '../services/game-engine.js';
import type { MissionEvaluationService } from '../services/mission-evaluation-service.js';
import { getMissionScriptOrThrow } from '../services/mission-context.js';

interface MeetingState {
  messages: LLMMessage[];
  missionId: string;
  transcript: { role: 'client' | 'player'; message: string }[];
}

/**
 * Create the meeting router for client meeting Q&A.
 */
export function createMeetingRouter(
  llm: LLMAdapter,
  engine: GameEngine,
  evaluationService: MissionEvaluationService,
): Router {
  const router = Router();
  const meetings = new Map<string, MeetingState>();

  // POST /start — start a client meeting
  router.post('/start', async (req, res) => {
    try {
      const { missionId, proposalSummary } = req.body;
      if (!missionId || typeof missionId !== 'string') {
        res.status(400).json({ error: 'missionId is required and must be a string' });
        return;
      }
      if (!proposalSummary || typeof proposalSummary !== 'string') {
        res.status(400).json({ error: 'proposalSummary is required and must be a string' });
        return;
      }

      const mission = getMissionScriptOrThrow(missionId);

      const systemMessage: LLMMessage = {
        role: 'system',
        content: [
          mission.clientPersona,
          '',
          'Meeting mode instructions:',
          '- You are in a live vendor evaluation meeting.',
          '- Ask pointed follow-up questions about technical choices, cost justification, rollout risk, and business impact.',
          '- Keep each reply to 2-4 sentences.',
          '- Sound like the actual client, not a generic judge.',
        ].join('\n'),
      };

      const userMessage: LLMMessage = {
        role: 'user',
        content: [
          `We are here to present a proposal for mission ${mission.id}: ${mission.title}.`,
          '',
          `[Proposal Summary]`,
          proposalSummary,
          '',
          '[Your first response]',
          'React like the client and open with your first real concern or challenge.',
        ].join('\n'),
      };

      const messages: LLMMessage[] = [systemMessage, userMessage];
      const response = await llm.chat(messages, {
        temperature: 0.3,
        maxTokens: 180,
      });

      const openingReply = response.content.trim() || fallbackMeetingReply(missionId, 0);

      const assistantMessage: LLMMessage = {
        role: 'assistant',
        content: openingReply,
      };

      meetings.set(missionId, {
        messages: [systemMessage, userMessage, assistantMessage],
        missionId,
        transcript: [{ role: 'client', message: openingReply }],
      });

      res.json({ message: openingReply });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // POST /respond — send a response in an ongoing meeting
  router.post('/respond', async (req, res) => {
    try {
      const { missionId, playerResponse } = req.body;
      if (!missionId || typeof missionId !== 'string') {
        res.status(400).json({ error: 'missionId is required and must be a string' });
        return;
      }
      if (!playerResponse || typeof playerResponse !== 'string') {
        res.status(400).json({ error: 'playerResponse is required and must be a string' });
        return;
      }

      const meeting = meetings.get(missionId);
      if (!meeting) {
        res.status(404).json({ error: 'No active meeting for this mission. Call /start first.' });
        return;
      }

      const playerMessage: LLMMessage = {
        role: 'user',
        content: playerResponse,
      };
      meeting.messages.push(playerMessage);

      const response = await llm.chat(meeting.messages, {
        temperature: 0.3,
        maxTokens: 180,
      });

      const reply = response.content.trim() || fallbackMeetingReply(missionId, meeting.transcript.length);

      const assistantMessage: LLMMessage = {
        role: 'assistant',
        content: reply,
      };
      meeting.messages.push(assistantMessage);
      meeting.transcript.push({ role: 'player', message: playerResponse });
      meeting.transcript.push({ role: 'client', message: reply });

      res.json({ message: reply });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // POST /complete — evaluate meeting and finish mission
  router.post('/complete', async (req, res) => {
    try {
      const { playerId, missionId, proposal, consultedNpcRoles, directorReviewed } = req.body as {
        playerId?: string;
        missionId?: string;
        proposal?: ProposalConfig;
        consultedNpcRoles?: string[];
        directorReviewed?: boolean;
      };

      if (!playerId || typeof playerId !== 'string') {
        res.status(400).json({ error: 'playerId is required and must be a string' });
        return;
      }
      if (!missionId || typeof missionId !== 'string') {
        res.status(400).json({ error: 'missionId is required and must be a string' });
        return;
      }
      if (!proposal || typeof proposal !== 'object') {
        res.status(400).json({ error: 'proposal is required' });
        return;
      }

      const mission = getMissionScriptOrThrow(missionId);
      const meeting = meetings.get(missionId);
      if (!meeting) {
        res.status(404).json({ error: 'No active meeting for this mission. Call /start first.' });
        return;
      }

      const outcome = await evaluationService.scoreMeeting({
        missionId,
        proposal,
        transcript: meeting.transcript,
        researchCount: engine.getResearchCount(playerId, missionId),
        consultedNpcRoles: Array.isArray(consultedNpcRoles) ? consultedNpcRoles : [],
        directorReviewed: Boolean(directorReviewed),
      });

      engine.completeMission(playerId, outcome.score, mission.knowledgeNodes);
      const player = engine.getPlayer(playerId);
      meetings.delete(missionId);

      res.json({
        ...outcome,
        player,
      });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  return router;
}

function fallbackMeetingReply(missionId: string, turnCount: number): string {
  const mission = getMissionScriptOrThrow(missionId);
  const challenge = mission.challengeQuestions[turnCount % mission.challengeQuestions.length];
  return `先别给我泛泛的承诺。请你直接回答这个问题：${challenge}`;
}
