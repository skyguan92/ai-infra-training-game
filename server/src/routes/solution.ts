import { Router } from 'express';
import type { ScoringService } from '../services/scoring-service.js';

/**
 * Create the solution router for proposal estimation.
 */
export function createSolutionRouter(scoringService: ScoringService): Router {
  const router = Router();

  // POST /estimate — estimate a proposal's performance and cost
  router.post('/estimate', (req, res) => {
    try {
      const proposal = req.body;
      if (!proposal.hardwareId || !proposal.frameworkId || !proposal.hardwareQuantity) {
        res.status(400).json({
          error: 'hardwareId, frameworkId, and hardwareQuantity are required',
        });
        return;
      }
      const estimate = scoringService.getEstimate(proposal);
      res.json(estimate);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  return router;
}
