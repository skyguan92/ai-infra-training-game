import Database from 'better-sqlite3';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { PlayerState, MissionPhase, MissionScript, MissionScore, Rating } from '../../../shared/types.js';
import { getMissionsByChapter } from '../data/chapter1.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/** Ordered mission phases for progression */
const PHASE_ORDER: MissionPhase[] = [
  'briefing',
  'gathering',
  'designing',
  'reviewing',
  'presenting',
  'scored',
];

/** Level titles by level number */
const LEVEL_TITLES: Record<number, string> = {
  1: 'Junior Consultant',
  2: 'Consultant',
  3: 'Senior Consultant',
  4: 'Solution Architect',
};

/** EXP awarded per rating */
const EXP_PER_RATING: Record<Rating, number> = {
  S: 120,
  A: 80,
  B: 50,
  C: 20,
};

/** Reputation change per rating */
const REP_PER_RATING: Record<Rating, number> = {
  S: 2,
  A: 1,
  B: 0,
  C: -1,
};

/**
 * GameEngine — core state machine for player progression and mission management.
 *
 * Manages players, missions, scoring, and progression through a SQLite database.
 */
export class GameEngine {
  private db: Database.Database;

  constructor(db: Database.Database) {
    this.db = db;
  }

  /**
   * Initialize the database schema from schema.sql.
   */
  async initSchema(): Promise<void> {
    const schemaPath = path.join(__dirname, '..', 'data', 'schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf-8');
    // Run SQL schema statements
    this.db.exec(schema);
  }

  /**
   * Create a new player with default starting values.
   */
  createPlayer(name: string): PlayerState {
    const id = crypto.randomUUID();
    const stmt = this.db.prepare(`
      INSERT INTO players (id, name, level, title, exp, exp_to_next_level, reputation, current_chapter, knowledge_nodes, completed_missions)
      VALUES (?, ?, 1, 'Junior Consultant', 0, 100, 0, 1, '[]', '[]')
    `);
    stmt.run(id, name);
    return this.getPlayer(id)!;
  }

  /**
   * Retrieve a player by ID. Returns null if not found.
   */
  getPlayer(id: string): PlayerState | null {
    const row = this.db.prepare('SELECT * FROM players WHERE id = ?').get(id) as PlayerRow | undefined;
    if (!row) return null;
    return rowToPlayerState(row);
  }

  /**
   * Start a mission for a player. Sets current_mission and phase to 'briefing'.
   */
  startMission(playerId: string, missionId: string): void {
    this.db.prepare(`
      UPDATE players SET current_mission = ?, current_phase = 'briefing', updated_at = datetime('now')
      WHERE id = ?
    `).run(missionId, playerId);
  }

  /**
   * Advance the player's current mission phase to the next phase in PHASE_ORDER.
   * Throws if no active mission or already at 'scored'.
   */
  advancePhase(playerId: string): void {
    const player = this.getPlayer(playerId);
    if (!player || !player.currentPhase) {
      throw new Error('No active mission to advance phase');
    }

    const currentIndex = PHASE_ORDER.indexOf(player.currentPhase);
    if (currentIndex === -1 || currentIndex >= PHASE_ORDER.length - 1) {
      throw new Error(`Cannot advance past phase: ${player.currentPhase}`);
    }

    const nextPhase = PHASE_ORDER[currentIndex + 1];
    this.db.prepare(`
      UPDATE players SET current_phase = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(nextPhase, playerId);
  }

  /**
   * Complete a mission for a player.
   * Saves mission result, awards EXP and reputation, handles level-up,
   * merges knowledge nodes, and clears mission state.
   */
  completeMission(playerId: string, score: MissionScore, knowledgeNodes: string[]): void {
    const player = this.getPlayer(playerId);
    if (!player) {
      throw new Error(`Player not found: ${playerId}`);
    }

    // Save mission result
    const resultId = crypto.randomUUID();
    this.db.prepare(`
      INSERT INTO mission_results (id, player_id, mission_id, technical_fit, cost_reasoning, presentation, research_depth, total, rating, feedback)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      resultId,
      playerId,
      score.missionId,
      score.technicalFit,
      score.costReasoning,
      score.presentationPerformance,
      score.researchDepth,
      score.total,
      score.rating,
      score.feedback,
    );

    // Calculate EXP and reputation changes
    const expGain = EXP_PER_RATING[score.rating];
    const repGain = REP_PER_RATING[score.rating];

    let newExp = player.exp + expGain;
    let newLevel = player.level;
    let newExpToNext = player.expToNext;

    // Level up check
    while (newExp >= newExpToNext) {
      newExp -= newExpToNext;
      newLevel += 1;
      newExpToNext = newLevel * 100;
    }

    const newTitle = LEVEL_TITLES[newLevel] || LEVEL_TITLES[4]!;
    const newReputation = player.reputation + repGain;

    // Merge knowledge nodes (deduplicate)
    const existingNodes = new Set(player.knowledgeNodes);
    for (const node of knowledgeNodes) {
      existingNodes.add(node);
    }
    const mergedNodes = Array.from(existingNodes);

    // Add to completed missions
    const completedMissions = [...player.completedMissions];
    if (!completedMissions.includes(score.missionId)) {
      completedMissions.push(score.missionId);
    }

    // Update player state — clear mission, update stats
    this.db.prepare(`
      UPDATE players
      SET exp = ?, level = ?, title = ?, exp_to_next_level = ?,
          reputation = ?, knowledge_nodes = ?, completed_missions = ?,
          current_mission = NULL, current_phase = NULL,
          updated_at = datetime('now')
      WHERE id = ?
    `).run(
      newExp,
      newLevel,
      newTitle,
      newExpToNext,
      newReputation,
      JSON.stringify(mergedNodes),
      JSON.stringify(completedMissions),
      playerId,
    );
  }

  /**
   * Get available missions for a player based on their current chapter.
   */
  getAvailableMissions(playerId: string): MissionScript[] {
    const player = this.getPlayer(playerId);
    if (!player) {
      throw new Error(`Player not found: ${playerId}`);
    }
    return getMissionsByChapter(player.chapter);
  }

  /**
   * Log a research query for a player's current mission.
   */
  logResearch(playerId: string, missionId: string, query: string): void {
    this.db.prepare(`
      INSERT INTO research_log (player_id, mission_id, query)
      VALUES (?, ?, ?)
    `).run(playerId, missionId, query);
  }

  /**
   * Get the number of research queries for a player on a specific mission.
   */
  getResearchCount(playerId: string, missionId: string): number {
    const row = this.db.prepare(`
      SELECT COUNT(*) as count FROM research_log
      WHERE player_id = ? AND mission_id = ?
    `).get(playerId, missionId) as { count: number };
    return row.count;
  }
}

// === Internal helpers ===

interface PlayerRow {
  id: string;
  name: string;
  level: number;
  title: string;
  exp: number;
  exp_to_next_level: number;
  reputation: number;
  current_chapter: number;
  current_mission: string | null;
  current_phase: string | null;
  knowledge_nodes: string;
  completed_missions: string;
  created_at: string;
  updated_at: string;
}

function rowToPlayerState(row: PlayerRow): PlayerState {
  return {
    id: row.id,
    name: row.name,
    level: row.level,
    title: row.title,
    exp: row.exp,
    expToNext: row.exp_to_next_level,
    reputation: row.reputation,
    chapter: row.current_chapter,
    currentMission: row.current_mission,
    currentPhase: row.current_phase as MissionPhase | null,
    knowledgeNodes: JSON.parse(row.knowledge_nodes),
    completedMissions: JSON.parse(row.completed_missions),
  };
}
