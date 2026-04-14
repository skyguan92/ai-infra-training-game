import { Router } from 'express';
import type { ScoringService } from '../services/scoring-service.js';
import type { MissionEvaluationService } from '../services/mission-evaluation-service.js';

/**
 * Create the solution router for proposal estimation.
 */
export function createSolutionRouter(
  scoringService: ScoringService,
  evaluationService: MissionEvaluationService,
): Router {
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

  // POST /review — director review with mission-aware feedback
  router.post('/review', async (req, res) => {
    try {
      const {
        missionId,
        proposal,
        consultedNpcRoles,
        researchQueries,
      } = req.body as {
        missionId?: string;
        proposal?: Parameters<ScoringService['getEstimate']>[0];
        consultedNpcRoles?: string[];
        researchQueries?: string[];
      };

      if (!missionId || typeof missionId !== 'string') {
        res.status(400).json({ error: 'missionId is required and must be a string' });
        return;
      }
      if (!proposal || typeof proposal !== 'object') {
        res.status(400).json({ error: 'proposal is required' });
        return;
      }

      const result = await evaluationService.reviewProposal(
        missionId,
        proposal,
        Array.isArray(consultedNpcRoles) ? consultedNpcRoles : [],
        Array.isArray(researchQueries) ? researchQueries : [],
      );

      res.json(result);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  return router;
}
