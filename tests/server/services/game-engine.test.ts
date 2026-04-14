import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import Database from 'better-sqlite3';
import { GameEngine } from '@server/services/game-engine.js';
import type { MissionPhase } from '@shared/types.js';

describe('GameEngine', () => {
  let db: Database.Database;
  let engine: GameEngine;

  beforeEach(async () => {
    db = new Database(':memory:');
    engine = new GameEngine(db);
    await engine.initSchema();
  });

  afterEach(() => {
    db.close();
  });

  describe('createPlayer', () => {
    it('creates player with level 1, "Junior Consultant" title, 0 EXP', () => {
      const player = engine.createPlayer('TestPlayer');

      expect(player.id).toBeDefined();
      expect(player.name).toBe('TestPlayer');
      expect(player.level).toBe(1);
      expect(player.title).toBe('Junior Consultant');
      expect(player.exp).toBe(0);
      expect(player.expToNext).toBe(100);
      expect(player.reputation).toBe(0);
      expect(player.chapter).toBe(1);
      expect(player.currentMission).toBeNull();
      expect(player.currentPhase).toBeNull();
      expect(player.knowledgeNodes).toEqual([]);
      expect(player.completedMissions).toEqual([]);
    });
  });

  describe('getPlayer', () => {
    it('retrieves an existing player by ID', () => {
      const created = engine.createPlayer('TestPlayer');
      const fetched = engine.getPlayer(created.id);

      expect(fetched).toBeDefined();
      expect(fetched!.id).toBe(created.id);
      expect(fetched!.name).toBe('TestPlayer');
    });

    it('returns null for non-existent player', () => {
      const result = engine.getPlayer('nonexistent');
      expect(result).toBeNull();
    });
  });

  describe('startMission', () => {
    it('sets currentMission and phase to briefing', () => {
      const player = engine.createPlayer('TestPlayer');
      engine.startMission(player.id, 'ch1_mission1');

      const updated = engine.getPlayer(player.id);
      expect(updated!.currentMission).toBe('ch1_mission1');
      expect(updated!.currentPhase).toBe('briefing');
    });
  });

  describe('advancePhase', () => {
    it('progresses through all phases: briefing -> gathering -> designing -> reviewing -> presenting -> scored', () => {
      const player = engine.createPlayer('TestPlayer');
      engine.startMission(player.id, 'ch1_mission1');

      const expectedPhases: MissionPhase[] = [
        'gathering',
        'designing',
        'reviewing',
        'presenting',
        'scored',
      ];

      for (const expected of expectedPhases) {
        engine.advancePhase(player.id);
        const updated = engine.getPlayer(player.id);
        expect(updated!.currentPhase).toBe(expected);
      }
    });

    it('throws when no active mission', () => {
      const player = engine.createPlayer('TestPlayer');
      expect(() => engine.advancePhase(player.id)).toThrow();
    });

    it('throws when already at scored phase', () => {
      const player = engine.createPlayer('TestPlayer');
      engine.startMission(player.id, 'ch1_mission1');

      // Advance through all phases to scored
      for (let i = 0; i < 5; i++) {
        engine.advancePhase(player.id);
      }

      const updated = engine.getPlayer(player.id);
      expect(updated!.currentPhase).toBe('scored');
      expect(() => engine.advancePhase(player.id)).toThrow();
    });
  });

  describe('completeMission', () => {
    it('awards EXP based on rating S (triggers level up)', () => {
      const player = engine.createPlayer('TestPlayer');
      engine.startMission(player.id, 'ch1_mission1');

      const score = {
        missionId: 'ch1_mission1',
        technicalFit: 25,
        costReasoning: 25,
        presentationPerformance: 25,
        researchDepth: 25,
        total: 100,
        rating: 'S' as const,
        feedback: 'Excellent work!',
      };

      engine.completeMission(player.id, score, ['gpu_basics']);

      const updated = engine.getPlayer(player.id);
      // S rating = 120 EXP, which exceeds 100 threshold -> level up
      // Remaining EXP: 120 - 100 = 20
      expect(updated!.level).toBe(2);
      expect(updated!.exp).toBe(20);
      expect(updated!.reputation).toBe(2); // S rating = +2
      expect(updated!.currentMission).toBeNull();
      expect(updated!.currentPhase).toBeNull();
      expect(updated!.knowledgeNodes).toContain('gpu_basics');
      expect(updated!.completedMissions).toContain('ch1_mission1');
    });

    it('awards EXP based on rating A', () => {
      const player = engine.createPlayer('TestPlayer');
      engine.startMission(player.id, 'ch1_mission1');

      const score = {
        missionId: 'ch1_mission1',
        technicalFit: 20,
        costReasoning: 20,
        presentationPerformance: 20,
        researchDepth: 20,
        total: 80,
        rating: 'A' as const,
        feedback: 'Good work!',
      };

      engine.completeMission(player.id, score, ['gpu_basics']);

      const updated = engine.getPlayer(player.id);
      expect(updated!.exp).toBe(80); // A rating = 80 EXP
      expect(updated!.reputation).toBe(1); // A rating = +1
    });

    it('awards EXP based on rating B', () => {
      const player = engine.createPlayer('TestPlayer');
      engine.startMission(player.id, 'ch1_mission1');

      const score = {
        missionId: 'ch1_mission1',
        technicalFit: 15,
        costReasoning: 15,
        presentationPerformance: 15,
        researchDepth: 15,
        total: 60,
        rating: 'B' as const,
        feedback: 'Decent work.',
      };

      engine.completeMission(player.id, score, []);

      const updated = engine.getPlayer(player.id);
      expect(updated!.exp).toBe(50); // B rating = 50 EXP
      expect(updated!.reputation).toBe(0); // B rating = 0
    });

    it('awards EXP based on rating C', () => {
      const player = engine.createPlayer('TestPlayer');
      engine.startMission(player.id, 'ch1_mission1');

      const score = {
        missionId: 'ch1_mission1',
        technicalFit: 10,
        costReasoning: 10,
        presentationPerformance: 10,
        researchDepth: 10,
        total: 40,
        rating: 'C' as const,
        feedback: 'Needs improvement.',
      };

      engine.completeMission(player.id, score, []);

      const updated = engine.getPlayer(player.id);
      expect(updated!.exp).toBe(20); // C rating = 20 EXP
      expect(updated!.reputation).toBe(-1); // C rating = -1
    });

    it('levels up when EXP exceeds threshold', () => {
      const player = engine.createPlayer('TestPlayer');

      // Complete first mission with S rating (120 EXP, need 100 to level up)
      engine.startMission(player.id, 'ch1_mission1');
      const score = {
        missionId: 'ch1_mission1',
        technicalFit: 25,
        costReasoning: 25,
        presentationPerformance: 25,
        researchDepth: 25,
        total: 100,
        rating: 'S' as const,
        feedback: 'Excellent!',
      };

      engine.completeMission(player.id, score, []);

      const updated = engine.getPlayer(player.id);
      expect(updated!.level).toBe(2);
      expect(updated!.title).toBe('Consultant');
      expect(updated!.exp).toBe(20); // 120 - 100 = 20 remaining
      expect(updated!.expToNext).toBe(200); // level 2 * 100
    });

    it('merges knowledge nodes without duplicates', () => {
      const player = engine.createPlayer('TestPlayer');

      // First mission
      engine.startMission(player.id, 'ch1_mission1');
      engine.completeMission(
        player.id,
        {
          missionId: 'ch1_mission1',
          technicalFit: 10,
          costReasoning: 10,
          presentationPerformance: 10,
          researchDepth: 10,
          total: 40,
          rating: 'C' as const,
          feedback: 'OK.',
        },
        ['gpu_basics', 'inference_101'],
      );

      // Second mission with overlapping nodes
      engine.startMission(player.id, 'ch1_mission2');
      engine.completeMission(
        player.id,
        {
          missionId: 'ch1_mission2',
          technicalFit: 10,
          costReasoning: 10,
          presentationPerformance: 10,
          researchDepth: 10,
          total: 40,
          rating: 'C' as const,
          feedback: 'OK.',
        },
        ['gpu_basics', 'cost_analysis'],
      );

      const updated = engine.getPlayer(player.id);
      expect(updated!.knowledgeNodes).toEqual([
        'gpu_basics',
        'inference_101',
        'cost_analysis',
      ]);
    });

    it('clears mission state after completion', () => {
      const player = engine.createPlayer('TestPlayer');
      engine.startMission(player.id, 'ch1_mission1');

      engine.completeMission(
        player.id,
        {
          missionId: 'ch1_mission1',
          technicalFit: 25,
          costReasoning: 25,
          presentationPerformance: 25,
          researchDepth: 25,
          total: 100,
          rating: 'S' as const,
          feedback: 'Great!',
        },
        [],
      );

      const updated = engine.getPlayer(player.id);
      expect(updated!.currentMission).toBeNull();
      expect(updated!.currentPhase).toBeNull();
    });
  });

  describe('getAvailableMissions', () => {
    it('returns Chapter 1 missions for a new player', () => {
      const player = engine.createPlayer('TestPlayer');
      const missions = engine.getAvailableMissions(player.id);

      expect(missions.length).toBe(4);
      expect(missions.every((m) => m.chapter === 1)).toBe(true);
      expect(missions.some((m) => m.isTutorial)).toBe(true);
    });

    it('returns missions with expected IDs', () => {
      const player = engine.createPlayer('TestPlayer');
      const missions = engine.getAvailableMissions(player.id);
      const ids = missions.map((m) => m.id);

      expect(ids).toContain('ch1_tutorial');
      expect(ids).toContain('ch1_mission1');
      expect(ids).toContain('ch1_mission2');
      expect(ids).toContain('ch1_mission3');
    });
  });

  describe('logResearch', () => {
    it('logs a research query', () => {
      const player = engine.createPlayer('TestPlayer');
      engine.startMission(player.id, 'ch1_mission1');

      engine.logResearch(player.id, 'ch1_mission1', 'What is GPU inference?');
      engine.logResearch(player.id, 'ch1_mission1', 'NVIDIA A100 specs');

      const count = engine.getResearchCount(player.id, 'ch1_mission1');
      expect(count).toBe(2);
    });

    it('returns 0 for no research queries', () => {
      const player = engine.createPlayer('TestPlayer');
      const count = engine.getResearchCount(player.id, 'ch1_mission1');
      expect(count).toBe(0);
    });
  });
});
