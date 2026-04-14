import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { LLMAdapter, LLMChatOptions, LLMResponse } from '@server/services/llm-adapter';
import type { LLMMessage, LLMToolDefinition, LLMToolCall, DialogResponse } from '@server/types';
import type { DocChunk } from '@server/knowledge/loader';
import { KnowledgeRetriever } from '@server/knowledge/retriever';
import { NPCService } from '@server/services/npc-service';
import { NPC_PERSONAS } from '@server/data/npc-personas';

// ---------------------------------------------------------------------------
// Test fixtures
// ---------------------------------------------------------------------------

const testDocs: DocChunk[] = [
  {
    filePath: 'hardware/nvidia-a100.md',
    title: 'NVIDIA A100 80GB',
    category: 'hardware',
    vendor: 'NVIDIA',
    content:
      'The A100 is a datacenter GPU designed for AI training and inference workloads. ' +
      'It features 80GB of HBM2e memory and delivers approximately 40 QPS.',
  },
  {
    filePath: 'frameworks/vllm.md',
    title: 'vLLM',
    category: 'frameworks',
    vendor: 'open-source',
    content:
      'High-throughput inference framework with PagedAttention for efficient memory management.',
  },
  {
    filePath: 'solutions/tco-model.md',
    title: 'TCO Calculation Model',
    category: 'solutions',
    vendor: 'internal',
    content:
      'Total cost of ownership calculation methodology for AI inference deployments.',
  },
  {
    filePath: 'market/ai-market-2024.md',
    title: 'AI Market Analysis 2024',
    category: 'market',
    vendor: 'internal',
    content:
      'The AI inference market is growing rapidly with increasing demand for efficient GPU clusters.',
  },
  {
    filePath: 'products/inference-cloud.md',
    title: 'Inference Cloud Platform',
    category: 'products',
    vendor: 'internal',
    content:
      'Our flagship inference platform provides auto-scaling GPU clusters for production workloads.',
  },
];

// ---------------------------------------------------------------------------
// MockLLMAdapter — first call returns tool call, second returns final text
// ---------------------------------------------------------------------------

class MockLLMAdapter implements LLMAdapter {
  callCount = 0;
  lastMessages: LLMMessage[] = [];

  async chat(messages: LLMMessage[], _options?: LLMChatOptions): Promise<LLMResponse> {
    return { content: 'mock chat response', toolCalls: [] };
  }

  async chatWithTools(
    messages: LLMMessage[],
    _tools: LLMToolDefinition[],
    _options?: LLMChatOptions,
  ): Promise<LLMResponse> {
    this.callCount++;
    this.lastMessages = messages;

    if (this.callCount === 1) {
      // First call: request a tool call
      return {
        content: '',
        toolCalls: [
          {
            id: 'call_001',
            type: 'function',
            function: {
              name: 'search_docs',
              arguments: JSON.stringify({ query: 'GPU inference A100' }),
            },
          },
        ],
      };
    }

    // Subsequent calls: return final text with suggestions
    return {
      content:
        'The A100 GPU features 80GB of HBM2e memory and delivers approximately 40 QPS for LLM inference.\n\n' +
        'Here are some follow-up questions you might explore:\n' +
        '1. How does the A100 compare to the B200?\n' +
        '2. What frameworks work best with the A100?\n' +
        '- What is the TCO for an A100-based deployment?',
      toolCalls: [],
    };
  }
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('NPCService', () => {
  let mockLLM: MockLLMAdapter;
  let retriever: KnowledgeRetriever;
  let service: NPCService;

  beforeEach(() => {
    mockLLM = new MockLLMAdapter();
    retriever = new KnowledgeRetriever(testDocs);
    service = new NPCService(mockLLM, retriever);
  });

  it('chat returns a response with content', async () => {
    const result: DialogResponse = await service.chat('tech_expert', 'Tell me about GPUs', null);

    expect(result.message).toBeTruthy();
    expect(typeof result.message).toBe('string');
    expect(result).toHaveProperty('docReferences');
    expect(result).toHaveProperty('suggestions');
    expect(Array.isArray(result.docReferences)).toBe(true);
    expect(Array.isArray(result.suggestions)).toBe(true);
  });

  it('chat executes tool calls and returns doc references', async () => {
    const result = await service.chat('tech_expert', 'Tell me about the A100 GPU', null);

    // The mock LLM issues a search_docs tool call on the first round,
    // so the service should have called the retriever and gathered doc refs.
    expect(mockLLM.callCount).toBe(2); // first call -> tool call, second call -> final text
    expect(result.docReferences.length).toBeGreaterThan(0);
    // Doc references should be file paths from the search results
    expect(result.docReferences.some((ref) => ref.includes('hardware/'))).toBe(true);
  });

  it('directory scoping is correct per NPC role', async () => {
    const searchSpy = vi.spyOn(retriever, 'search');

    await service.chat('analyst', 'What is the market outlook?', null);

    // The analyst should scope searches to ['market/', 'hardware/']
    expect(searchSpy).toHaveBeenCalled();
    const callArgs = searchSpy.mock.calls[0];
    expect(callArgs[1]?.directories).toEqual(
      NPC_PERSONAS['analyst'].accessibleDirectories,
    );
  });

  it('conversation history is maintained across calls', async () => {
    await service.chat('tech_expert', 'What is the A100?', null);

    // Reset mock call count for clarity
    mockLLM.callCount = 0;

    await service.chat('tech_expert', 'How does it compare to the B200?', null);

    // The second call's messages should include the first exchange
    // (system prompt + player msg 1 + assistant response 1 + player msg 2)
    const messages = mockLLM.lastMessages;
    const userMessages = messages.filter((m) => m.role === 'user');
    // Should have at least 2 user messages: the first chat and the second chat
    expect(userMessages.length).toBeGreaterThanOrEqual(2);
    expect(userMessages[0].content).toBe('What is the A100?');
    expect(userMessages[userMessages.length - 1].content).toBe('How does it compare to the B200?');
  });

  it('conversation history is capped at 20 messages', async () => {
    // Create a mock that never returns tool calls to keep things simple
    const simpleMock: LLMAdapter = {
      async chat() {
        return { content: 'ok', toolCalls: [] };
      },
      async chatWithTools() {
        return { content: 'Response text', toolCalls: [] };
      },
    };

    const simpleService = new NPCService(simpleMock, retriever);

    // Send 15 messages — each produces 1 user + 1 assistant = 2 messages = 30 total
    for (let i = 0; i < 15; i++) {
      await simpleService.chat('tech_expert', `Message number ${i}`, null);
    }

    // Access internal history to check cap
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const history = (simpleService as any).conversationHistory.get('tech_expert') as LLMMessage[];
    expect(history.length).toBeLessThanOrEqual(20);
  });
});

describe('NPC_PERSONAS', () => {
  it('defines all 5 NPC roles', () => {
    const roles = ['tech_expert', 'analyst', 'product_manager', 'account_manager', 'director'] as const;
    for (const role of roles) {
      expect(NPC_PERSONAS[role]).toBeDefined();
      expect(NPC_PERSONAS[role].role).toBe(role);
      expect(NPC_PERSONAS[role].name).toBeTruthy();
      expect(NPC_PERSONAS[role].title).toBeTruthy();
      expect(NPC_PERSONAS[role].systemPrompt.length).toBeGreaterThan(100);
      expect(NPC_PERSONAS[role].accessibleDirectories.length).toBeGreaterThan(0);
    }
  });

  it('tech_expert has correct accessible directories', () => {
    expect(NPC_PERSONAS['tech_expert'].accessibleDirectories).toEqual([
      'hardware/',
      'frameworks/',
      'solutions/',
    ]);
  });

  it('director has the broadest access', () => {
    expect(NPC_PERSONAS['director'].accessibleDirectories.length).toBe(5);
  });
});
