import { api } from './api';
import type { PlayerState, MissionScript } from '@shared/types';

class GameState {
  player: PlayerState | null = null;
  missions: MissionScript[] = [];

  async init(): Promise<void> {
    // Check localStorage for existing player ID
    let playerId = localStorage.getItem('playerId');
    if (playerId) {
      try {
        this.player = await api.getPlayer(playerId);
      } catch {
        playerId = null; // Player not found, create new one
      }
    }

    if (!playerId) {
      this.player = await api.createPlayer('Player');
      localStorage.setItem('playerId', this.player.id);
    }

    // Load available missions
    this.missions = await api.getMissions(this.player!.id);
  }

  async startMission(missionId: string): Promise<void> {
    if (!this.player) return;
    this.player = await api.startMission(this.player.id, missionId);
  }

  async advancePhase(): Promise<void> {
    if (!this.player) return;
    this.player = await api.advancePhase(this.player.id);
  }

  async completeMission(missionId: string, score: any, knowledgeNodes: string[]): Promise<void> {
    if (!this.player) return;
    this.player = await api.completeMission(this.player.id, missionId, score, knowledgeNodes);
  }

  async refresh(): Promise<void> {
    if (!this.player) return;
    this.player = await api.getPlayer(this.player.id);
    this.missions = await api.getMissions(this.player!.id);
  }

  get currentMissionId(): string | null {
    return this.player?.currentMission ?? null;
  }

  get currentPhase(): string | null {
    return this.player?.currentPhase ?? null;
  }
}

export const gameState = new GameState();
