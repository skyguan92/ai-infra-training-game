import type { LLMMessage, LLMToolCall, LLMToolDefinition } from '../types.js';

export type { LLMMessage, LLMToolCall, LLMToolDefinition };

export interface LLMChatOptions {
  temperature?: number;
  maxTokens?: number;
  model?: string;
}

export interface LLMResponse {
  content: string;
  toolCalls: LLMToolCall[];
  reasoningContent?: string;
}

export interface LLMAdapter {
  chat(messages: LLMMessage[], options?: LLMChatOptions): Promise<LLMResponse>;
  chatWithTools(
    messages: LLMMessage[],
    tools: LLMToolDefinition[],
    options?: LLMChatOptions,
  ): Promise<LLMResponse>;
  chatStream?(
    messages: LLMMessage[],
    tools: LLMToolDefinition[],
    options?: LLMChatOptions,
  ): AsyncIterable<LLMStreamChunk>;
}

export interface LLMStreamChunk {
  type: 'content' | 'tool_call' | 'done';
  content?: string;
  toolCall?: LLMToolCall;
  reasoningContent?: string;
}
