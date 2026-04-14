import { describe, it, expect, beforeEach } from 'vitest';
import type { LLMAdapter, LLMChatOptions, LLMResponse } from '@server/services/llm-adapter';
import type { LLMMessage, LLMToolDefinition, LLMToolCall } from '@server/types';

// MockLLMProvider implements LLMAdapter for testing purposes
class MockLLMProvider implements LLMAdapter {
  async chat(messages: LLMMessage[], options?: LLMChatOptions): Promise<LLMResponse> {
    return {
      content: 'mock response',
      toolCalls: [],
    };
  }

  async chatWithTools(
    messages: LLMMessage[],
    tools: LLMToolDefinition[],
    options?: LLMChatOptions,
  ): Promise<LLMResponse> {
    return {
      content: '',
      toolCalls: [
        {
          id: 'call_mock_001',
          type: 'function',
          function: {
            name: 'mock_tool',
            arguments: JSON.stringify({ param: 'value' }),
          },
        },
      ],
    };
  }
}

describe('LLMAdapter', () => {
  let provider: MockLLMProvider;

  beforeEach(() => {
    provider = new MockLLMProvider();
  });

  it('MockLLMProvider.chat() returns a content string', async () => {
    const messages: LLMMessage[] = [{ role: 'user', content: 'Hello' }];
    const result = await provider.chat(messages);
    expect(result.content).toBe('mock response');
  });

  it('MockLLMProvider.chat() returns an empty toolCalls array', async () => {
    const messages: LLMMessage[] = [{ role: 'user', content: 'Hello' }];
    const result = await provider.chat(messages);
    expect(result.toolCalls).toEqual([]);
  });

  it('MockLLMProvider.chatWithTools() returns tool calls array', async () => {
    const messages: LLMMessage[] = [{ role: 'user', content: 'Use the tool' }];
    const tools: LLMToolDefinition[] = [
      {
        type: 'function',
        function: {
          name: 'mock_tool',
          description: 'A mock tool',
          parameters: { type: 'object', properties: { param: { type: 'string' } } },
        },
      },
    ];
    const result = await provider.chatWithTools(messages, tools);
    expect(result.toolCalls).toHaveLength(1);
    expect(result.toolCalls[0].function.name).toBe('mock_tool');
  });

  it('LLMResponse has the correct shape: content string + toolCalls array', async () => {
    const messages: LLMMessage[] = [{ role: 'user', content: 'Hello' }];
    const result = await provider.chat(messages);

    // Verify shape
    expect(typeof result.content).toBe('string');
    expect(Array.isArray(result.toolCalls)).toBe(true);
  });

  it('LLMResponse from chatWithTools has correct tool call shape', async () => {
    const messages: LLMMessage[] = [{ role: 'user', content: 'Use tool' }];
    const tools: LLMToolDefinition[] = [
      {
        type: 'function',
        function: {
          name: 'mock_tool',
          description: 'A mock tool',
          parameters: {},
        },
      },
    ];
    const result = await provider.chatWithTools(messages, tools);
    const toolCall: LLMToolCall = result.toolCalls[0];

    expect(toolCall.id).toBe('call_mock_001');
    expect(toolCall.type).toBe('function');
    expect(toolCall.function.name).toBe('mock_tool');
    expect(typeof toolCall.function.arguments).toBe('string');
  });
});

describe('KimiProvider', () => {
  it('throws if KIMI_API_KEY is not set', async () => {
    // Unset the env var if it happens to be set
    const originalKey = process.env.KIMI_API_KEY;
    delete process.env.KIMI_API_KEY;

    try {
      const { KimiProvider } = await import('@server/services/kimi-provider');
      expect(() => new KimiProvider()).toThrow(/KIMI_API_KEY/);
    } finally {
      if (originalKey !== undefined) {
        process.env.KIMI_API_KEY = originalKey;
      }
    }
  });
});
