import { Router } from 'express';
import type { NPCService } from '../services/npc-service.js';
import type { NPCRole } from '../types.js';

const VALID_NPC_ROLES: NPCRole[] = [
  'tech_expert',
  'analyst',
  'product_manager',
  'account_manager',
  'director',
];

/**
 * Create the dialog router for NPC chat interactions.
 */
export function createDialogRouter(npcService: NPCService): Router {
  const router = Router();

  // POST /chat — send a message to an NPC
  router.post('/chat', async (req, res) => {
    try {
      const { npcRole, playerMessage, missionId } = req.body;
      if (!npcRole || typeof npcRole !== 'string') {
        res.status(400).json({ error: 'npcRole is required and must be a string' });
        return;
      }
      if (!VALID_NPC_ROLES.includes(npcRole as NPCRole)) {
        res.status(400).json({ error: `Invalid npcRole. Must be one of: ${VALID_NPC_ROLES.join(', ')}` });
        return;
      }
      if (!playerMessage || typeof playerMessage !== 'string') {
        res.status(400).json({ error: 'playerMessage is required and must be a string' });
        return;
      }
      const response = await npcService.chat(npcRole as NPCRole, playerMessage, missionId ?? null);
      res.json(response);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // POST /chat/stream — streaming NPC dialog via SSE
  router.post('/chat/stream', async (req, res) => {
    try {
      const { npcRole, playerMessage, missionId } = req.body;
      if (!npcRole || !VALID_NPC_ROLES.includes(npcRole as NPCRole)) {
        res.status(400).json({ error: 'Invalid npcRole' });
        return;
      }
      if (!playerMessage || typeof playerMessage !== 'string') {
        res.status(400).json({ error: 'playerMessage is required' });
        return;
      }

      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');

      for await (const event of npcService.chatStream(npcRole as NPCRole, playerMessage, missionId ?? null)) {
        res.write(`data: ${JSON.stringify(event)}\n\n`);
      }

      res.end();
    } catch (err) {
      if (!res.headersSent) {
        res.status(500).json({ error: (err as Error).message });
      } else {
        res.write(`data: ${JSON.stringify({ type: 'error', data: (err as Error).message })}\n\n`);
        res.end();
      }
    }
  });

  return router;
}
