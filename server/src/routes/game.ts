import { Router } from 'express';
import type { GameEngine } from '../services/game-engine.js';

/**
 * Create the game router for player CRUD and mission management.
 */
export function createGameRouter(engine: GameEngine): Router {
  const router = Router();

  // POST /players — create a new player
  router.post('/players', (req, res) => {
    try {
      const { name } = req.body;
      if (!name || typeof name !== 'string') {
        res.status(400).json({ error: 'name is required and must be a string' });
        return;
      }
      const player = engine.createPlayer(name);
      res.status(201).json(player);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // GET /players/:id — get player by ID
  router.get('/players/:id', (req, res) => {
    try {
      const player = engine.getPlayer(req.params.id);
      if (!player) {
        res.status(404).json({ error: 'Player not found' });
        return;
      }
      res.json(player);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // GET /players/:id/missions — get available missions
  router.get('/players/:id/missions', (req, res) => {
    try {
      const missions = engine.getAvailableMissions(req.params.id);
      res.json(missions);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // POST /players/:id/missions/:missionId/start — start a mission
  router.post('/players/:id/missions/:missionId/start', (req, res) => {
    try {
      engine.startMission(req.params.id, req.params.missionId);
      const player = engine.getPlayer(req.params.id);
      if (!player) {
        res.status(404).json({ error: 'Player not found' });
        return;
      }
      res.json(player);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // POST /players/:id/advance-phase — advance mission phase
  router.post('/players/:id/advance-phase', (req, res) => {
    try {
      engine.advancePhase(req.params.id);
      const player = engine.getPlayer(req.params.id);
      if (!player) {
        res.status(404).json({ error: 'Player not found' });
        return;
      }
      res.json(player);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // POST /players/:id/missions/:missionId/complete — complete a mission
  router.post('/players/:id/missions/:missionId/complete', (req, res) => {
    try {
      const { score, knowledgeNodes } = req.body;
      if (!score) {
        res.status(400).json({ error: 'score is required' });
        return;
      }
      if (!Array.isArray(knowledgeNodes)) {
        res.status(400).json({ error: 'knowledgeNodes must be an array' });
        return;
      }
      engine.completeMission(req.params.id, score, knowledgeNodes);
      const player = engine.getPlayer(req.params.id);
      if (!player) {
        res.status(404).json({ error: 'Player not found' });
        return;
      }
      res.json(player);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  return router;
}
