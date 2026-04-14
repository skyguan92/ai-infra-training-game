// Re-export all shared types
export type {
  NPCRole,
  MissionStatus,
  MissionPhase,
  Rating,
  PlayerState,
  MissionScript,
  ClientRequirements,
  ProposalConfig,
  ProposalEstimate,
  ProposalReview,
  MissionScore,
  MissionOutcome,
  DialogMessage,
  DialogRequest,
  DialogResponse,
  ResearchRequest,
  ResearchResult,
  HardwareSpec,
  FrameworkSpec,
} from '../../shared/types.js';

// === Server-only LLM types ===

export interface LLMMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  toolCallId?: string;
  toolCalls?: LLMToolCall[];
  reasoningContent?: string;
}

export interface LLMToolCall {
  id: string;
  type: 'function';
  function: {
    name: string;
    arguments: string;
  };
}

export interface LLMToolDefinition {
  type: 'function';
  function: {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  };
}
