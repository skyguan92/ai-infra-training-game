// === Type Aliases ===

/** NPC roles in the game */
export type NPCRole =
  | 'tech_expert'
  | 'analyst'
  | 'product_manager'
  | 'account_manager'
  | 'director';

/** Mission lifecycle status */
export type MissionStatus = 'locked' | 'available' | 'active' | 'completed';

/** Current phase within an active mission */
export type MissionPhase =
  | 'briefing'
  | 'gathering'
  | 'designing'
  | 'reviewing'
  | 'presenting'
  | 'scored';

/** Performance rating for a completed mission */
export type Rating = 'S' | 'A' | 'B' | 'C';

// === Player ===

export interface PlayerState {
  id: string;
  name: string;
  level: number;
  title: string;
  exp: number;
  expToNext: number;
  reputation: number;
  chapter: number;
  currentMission: string | null;
  currentPhase: MissionPhase | null;
  knowledgeNodes: string[];
  completedMissions: string[];
}

// === Missions ===

export interface MissionScript {
  id: string;
  chapter: number;
  title: string;
  description: string;
  clientName: string;
  clientPersona: string;
  clientIndustry: string;
  requirements: ClientRequirements;
  challengeQuestions: string[];
  knowledgeNodes: string[];
  isTutorial: boolean;
}

export interface ClientRequirements {
  qpsTarget: number;
  maxTTFT: number;
  monthlyBudget: number;
  requiresDomestic: boolean;
  preferredFrameworks: string[];
  specialNotes: string;
}

// === Proposals ===

export interface ProposalConfig {
  hardwareId: string;
  hardwareQuantity: number;
  frameworkId: string;
  deploymentMode: 'single' | 'distributed' | 'hybrid';
  highlights: string;
}

export interface ProposalEstimate {
  monthlyCost: number;
  estimatedQPS: number;
  estimatedTTFT: number;
  costPer1K: number;
  annualTCO: number;
}

export interface ProposalReview {
  verdict: 'ready' | 'risky' | 'blocked';
  headline: string;
  positives: string[];
  risks: string[];
  nextSteps: string[];
  revisedPitch: string;
}

// === Scoring ===

export interface MissionScore {
  missionId: string;
  technicalFit: number;
  costReasoning: number;
  presentationPerformance: number;
  researchDepth: number;
  total: number;
  rating: Rating;
  feedback: string;
}

export interface MissionOutcome {
  score: MissionScore;
  strengths: string[];
  risks: string[];
}

// === Dialog ===

export interface DialogMessage {
  role: 'player' | 'npc' | 'system';
  content: string;
  npcRole?: NPCRole;
  timestamp: number;
}

export interface DialogRequest {
  npcRole: NPCRole;
  playerMessage: string;
  missionId: string | null;
}

export interface DialogResponse {
  message: string;
  docReferences: string[];
  suggestions: string[];
}

// === Research ===

export interface ResearchRequest {
  query: string;
  playerId: string;
  missionId: string | null;
}

export interface ResearchResult {
  query: string;
  summary: string;
  sources: { title: string; url: string; snippet: string }[];
  timestamp: number;
}

// === Hardware & Framework Specs ===

export interface HardwareSpec {
  id: string;
  name: string;
  vendor: string;
  vram: number;
  qpsPerUnit: number;
  monthlyCost: number;
  ttft: number;
  domestic: boolean;
}

export interface FrameworkSpec {
  id: string;
  name: string;
  performanceMultiplier: number;
  supportedHardware: string[];
}
