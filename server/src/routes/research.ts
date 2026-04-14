import { Router } from 'express';
import type { ResearchService } from '../services/research-service.js';
import type { GameEngine } from '../services/game-engine.js';

/**
 * Create the research router for web search functionality.
 */
export function createResearchRouter(
  researchService: ResearchService,
  engine: GameEngine,
): Router {
  const router = Router();

  // POST /search — perform a research query
  router.post('/search', async (req, res) => {
    try {
      const { query, playerId, missionId } = req.body;
      if (!query || typeof query !== 'string') {
        res.status(400).json({ error: 'query is required and must be a string' });
        return;
      }
      if (!playerId || typeof playerId !== 'string') {
        res.status(400).json({ error: 'playerId is required and must be a string' });
        return;
      }

      // Log the research query if there's an active mission
      if (missionId) {
        engine.logResearch(playerId, missionId, query);
      }

      const result = await researchService.search(query, missionId ?? null);
      res.json({
        query,
        summary: result.summary,
        sources: result.sources,
        timestamp: Date.now(),
      });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  return router;
}
