import { Router } from 'express';
import type { LLMAdapter } from '../services/llm-adapter.js';
import type { LLMMessage } from '../types.js';

interface MeetingState {
  messages: LLMMessage[];
  missionId: string;
}

/**
 * Create the meeting router for client meeting Q&A.
 */
export function createMeetingRouter(llm: LLMAdapter): Router {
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

      const systemMessage: LLMMessage = {
        role: 'system',
        content:
          'You are a client in a business meeting evaluating an AI inference infrastructure proposal. ' +
          'You are skeptical but fair. Ask pointed questions about the technical choices, cost justification, ' +
          'and deployment timeline. Be professional but challenging. Keep responses concise (2-3 sentences).',
      };

      const userMessage: LLMMessage = {
        role: 'user',
        content: `Here is the proposal summary for our meeting:\n\n${proposalSummary}`,
      };

      const messages: LLMMessage[] = [systemMessage, userMessage];
      const response = await llm.chat(messages);

      const assistantMessage: LLMMessage = {
        role: 'assistant',
        content: response.content,
      };

      meetings.set(missionId, {
        messages: [systemMessage, userMessage, assistantMessage],
        missionId,
      });

      res.json({ message: response.content });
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

      const response = await llm.chat(meeting.messages);

      const assistantMessage: LLMMessage = {
        role: 'assistant',
        content: response.content,
      };
      meeting.messages.push(assistantMessage);

      res.json({ message: response.content });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  return router;
}
