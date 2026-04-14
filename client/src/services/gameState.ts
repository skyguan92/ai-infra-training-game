import type {
  MissionOutcome,
  MissionScript,
  PlayerState,
  ProposalConfig,
  ProposalEstimate,
  ProposalReview,
} from '@shared/types';
import { api } from './api';

interface ResearchEntry {
  query: string;
  summary: string;
  sources: { title: string; url: string; snippet: string }[];
  timestamp: number;
}

interface ReviewState {
  technicalFit: number;
  costReasoning: number;
  review: ProposalReview;
}

interface MissionSessionState {
  missionId: string;
  consultedNpcRoles: string[];
  researchEntries: ResearchEntry[];
  proposal: ProposalConfig | null;
  estimate: ProposalEstimate | null;
  review: ReviewState | null;
  outcome: MissionOutcome | null;
  directorReviewed: boolean;
  meetingStarted: boolean;
}

interface GameSnapshot {
  player: PlayerState | null;
  missions: MissionScript[];
  session: MissionSessionState | null;
  lastOutcome: MissionOutcome | null;
}

const STORAGE_KEY = 'missionSession';

function createEmptySession(missionId: string): MissionSessionState {
  return {
    missionId,
    consultedNpcRoles: [],
    researchEntries: [],
    proposal: null,
    estimate: null,
    review: null,
    outcome: null,
    directorReviewed: false,
    meetingStarted: false,
  };
}

class GameState {
  player: PlayerState | null = null;
  missions: MissionScript[] = [];
  session: MissionSessionState | null = null;
  lastOutcome: MissionOutcome | null = null;
  private listeners = new Set<() => void>();
  private snapshot: GameSnapshot = {
    player: null,
    missions: [],
    session: null,
    lastOutcome: null,
  };

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = (): GameSnapshot => this.snapshot;

  private notify() {
    this.snapshot = {
      player: this.player,
      missions: this.missions,
      session: this.session,
      lastOutcome: this.lastOutcome,
    };
    this.listeners.forEach((listener) => listener());
  }

  private persistSession() {
    if (!this.session) {
      localStorage.removeItem(STORAGE_KEY);
      return;
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.session));
  }

  private restoreSession() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      this.session = this.currentMissionId ? createEmptySession(this.currentMissionId) : null;
      return;
    }

    try {
      const parsed = JSON.parse(raw) as MissionSessionState;
      if (this.currentMissionId && parsed.missionId === this.currentMissionId) {
        this.session = parsed;
        return;
      }
    } catch {
      // Ignore broken storage and rebuild below.
    }

    this.session = this.currentMissionId ? createEmptySession(this.currentMissionId) : null;
    this.persistSession();
  }

  private ensureSession() {
    if (!this.currentMissionId) {
      this.session = null;
      this.persistSession();
      return null;
    }

    if (!this.session || this.session.missionId !== this.currentMissionId) {
      this.session = createEmptySession(this.currentMissionId);
      this.persistSession();
    }

    return this.session;
  }

  private async advancePhaseIf(currentPhase: PlayerState['currentPhase']) {
    if (!this.player || this.player.currentPhase !== currentPhase) {
      return;
    }

    this.player = await api.advancePhase(this.player.id);
  }

  async init(): Promise<void> {
    let playerId = localStorage.getItem('playerId');
    if (playerId) {
      try {
        this.player = await api.getPlayer(playerId);
      } catch {
        playerId = null;
      }
    }

    if (!playerId) {
      this.player = await api.createPlayer('Player');
      localStorage.setItem('playerId', this.player.id);
    }

    this.missions = await api.getMissions(this.player!.id);
    this.restoreSession();
    this.notify();
  }

  async startMission(missionId: string): Promise<void> {
    if (!this.player) return;
    this.player = await api.startMission(this.player.id, missionId);
    this.session = createEmptySession(missionId);
    this.persistSession();
    this.notify();
  }

  async refresh(): Promise<void> {
    if (!this.player) return;
    this.player = await api.getPlayer(this.player.id);
    this.missions = await api.getMissions(this.player.id);
    this.restoreSession();
    this.notify();
  }

  recordConsultedNPC(role: string) {
    const session = this.ensureSession();
    if (!session || role === 'director') return;

    if (!session.consultedNpcRoles.includes(role)) {
      session.consultedNpcRoles.push(role);
      this.persistSession();
      this.notify();
      void this.advancePhaseIf('briefing').then(() => this.notify());
    }
  }

  recordResearch(entry: ResearchEntry) {
    const session = this.ensureSession();
    if (!session) return;

    session.researchEntries = [entry, ...session.researchEntries].slice(0, 8);
    this.persistSession();
    this.notify();
    void this.advancePhaseIf('briefing').then(() => this.notify());
  }

  setProposal(proposal: ProposalConfig, estimate: ProposalEstimate | null) {
    const session = this.ensureSession();
    if (!session) return;

    session.proposal = proposal;
    session.estimate = estimate;
    session.review = null;
    session.directorReviewed = false;
    this.persistSession();
    this.notify();
    void this.advancePhaseIf('gathering').then(() => this.notify());
  }

  setReview(review: ReviewState, estimate: ProposalEstimate) {
    const session = this.ensureSession();
    if (!session) return;

    session.review = review;
    session.estimate = estimate;
    session.directorReviewed = true;
    this.persistSession();
    this.notify();
    void this.advancePhaseIf('designing').then(() => this.notify());
  }

  markMeetingStarted() {
    const session = this.ensureSession();
    if (!session) return;

    session.meetingStarted = true;
    this.persistSession();
    this.notify();
    void this.advancePhaseIf('reviewing').then(() => this.notify());
  }

  completeMission(outcome: MissionOutcome, player: PlayerState | null) {
    this.lastOutcome = outcome;
    this.player = player;
    this.restoreSession();
    if (!this.player?.currentMission) {
      this.session = null;
      localStorage.removeItem(STORAGE_KEY);
    }
    this.notify();
  }

  clearOutcome() {
    this.lastOutcome = null;
    this.notify();
  }

  get activeMission(): MissionScript | null {
    return this.missions.find((mission) => mission.id === this.currentMissionId) ?? null;
  }

  get currentMissionId(): string | null {
    return this.player?.currentMission ?? null;
  }

  get currentPhase(): string | null {
    return this.player?.currentPhase ?? null;
  }
}

export const gameState = new GameState();
export type { GameSnapshot, MissionSessionState, ResearchEntry, ReviewState };
