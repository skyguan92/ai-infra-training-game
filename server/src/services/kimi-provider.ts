import OpenAI from 'openai';
import type {
  ChatCompletionMessageParam,
  ChatCompletionTool,
  ChatCompletionMessageToolCall,
} from 'openai/resources/chat/completions.js';
import type { LLMMessage, LLMToolDefinition, LLMToolCall } from '../types.js';
import type { LLMAdapter, LLMChatOptions, LLMResponse, LLMStreamChunk } from './llm-adapter.js';

const DEFAULT_BASE_URL = 'https://api.moonshot.cn/v1';
const DEFAULT_MODEL = 'moonshot-v1-8k';

export class KimiProvider implements LLMAdapter {
  private client: OpenAI;
  private defaultModel: string;

  constructor() {
    const apiKey = process.env.KIMI_API_KEY;
    if (!apiKey) {
      throw new Error('KIMI_API_KEY environment variable is required');
    }

    this.defaultModel = process.env.KIMI_MODEL ?? DEFAULT_MODEL;
    const baseURL = process.env.KIMI_BASE_URL ?? DEFAULT_BASE_URL;

    this.client = new OpenAI({
      apiKey,
      baseURL,
      defaultHeaders: {
        'User-Agent': 'claude-code/1.0.0',
      },
    });
  }

  async chat(messages: LLMMessage[], options?: LLMChatOptions): Promise<LLMResponse> {
    const model = options?.model ?? this.defaultModel;

    const completion = await this.client.chat.completions.create({
      model,
      messages: this.mapMessages(messages),
      temperature: options?.temperature,
      max_tokens: options?.maxTokens,
    });

    const choice = completion.choices[0];
    return {
      content: choice.message.content ?? '',
      toolCalls: [],
    };
  }

  async chatWithTools(
    messages: LLMMessage[],
    tools: LLMToolDefinition[],
    options?: LLMChatOptions,
  ): Promise<LLMResponse> {
    const model = options?.model ?? this.defaultModel;

    const completion = await this.client.chat.completions.create({
      model,
      messages: this.mapMessages(messages),
      tools: this.mapTools(tools),
      temperature: options?.temperature,
      max_tokens: options?.maxTokens,
    });

    const choice = completion.choices[0];
    const rawToolCalls = choice.message.tool_calls ?? [];
    // Capture reasoning_content for models that support thinking (e.g., kimi-for-coding)
    const reasoningContent = (choice.message as unknown as Record<string, unknown>).reasoning_content as string | undefined;

    return {
      content: choice.message.content ?? '',
      toolCalls: rawToolCalls.map((tc: ChatCompletionMessageToolCall) => this.mapToolCall(tc)),
      reasoningContent: reasoningContent ?? undefined,
    };
  }

  async *chatStream(
    messages: LLMMessage[],
    tools: LLMToolDefinition[],
    options?: LLMChatOptions,
  ): AsyncIterable<LLMStreamChunk> {
    const model = options?.model ?? this.defaultModel;

    const stream = await this.client.chat.completions.create({
      model,
      messages: this.mapMessages(messages),
      tools: tools.length > 0 ? this.mapTools(tools) : undefined,
      temperature: options?.temperature,
      max_tokens: options?.maxTokens,
      stream: true,
    });

    const toolCallAccumulator: Map<number, { id: string; name: string; args: string }> = new Map();

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta;
      if (!delta) continue;

      // Content tokens
      if (delta.content) {
        yield { type: 'content', content: delta.content };
      }

      // Tool call deltas — accumulate until complete
      if (delta.tool_calls) {
        for (const tc of delta.tool_calls) {
          const existing = toolCallAccumulator.get(tc.index) ?? { id: '', name: '', args: '' };
          if (tc.id) existing.id = tc.id;
          if (tc.function?.name) existing.name = tc.function.name;
          if (tc.function?.arguments) existing.args += tc.function.arguments;
          toolCallAccumulator.set(tc.index, existing);
        }
      }
    }

    // Emit accumulated tool calls at the end
    for (const [, tc] of toolCallAccumulator) {
      yield {
        type: 'tool_call',
        toolCall: { id: tc.id, type: 'function', function: { name: tc.name, arguments: tc.args } },
      };
    }

    yield { type: 'done' };
  }

  private mapMessages(messages: LLMMessage[]): ChatCompletionMessageParam[] {
    return messages.map((msg): ChatCompletionMessageParam => {
      if (msg.role === 'tool') {
        return {
          role: 'tool',
          content: msg.content,
          tool_call_id: msg.toolCallId ?? '',
        };
      }

      if (msg.role === 'assistant' && msg.toolCalls && msg.toolCalls.length > 0) {
        const assistantMsg: Record<string, unknown> = {
          role: 'assistant',
          content: msg.content,
          tool_calls: msg.toolCalls.map((tc) => ({
            id: tc.id,
            type: 'function' as const,
            function: {
              name: tc.function.name,
              arguments: tc.function.arguments,
            },
          })),
        };
        // Preserve reasoning_content for thinking models (kimi-for-coding)
        if (msg.reasoningContent) {
          assistantMsg.reasoning_content = msg.reasoningContent;
        }
        return assistantMsg as unknown as ChatCompletionMessageParam;
      }

      return {
        role: msg.role as 'system' | 'user' | 'assistant',
        content: msg.content,
      };
    });
  }

  private mapTools(tools: LLMToolDefinition[]): ChatCompletionTool[] {
    return tools.map((tool) => ({
      type: 'function' as const,
      function: {
        name: tool.function.name,
        description: tool.function.description,
        parameters: tool.function.parameters,
      },
    }));
  }

  private mapToolCall(tc: ChatCompletionMessageToolCall): LLMToolCall {
    return {
      id: tc.id,
      type: 'function',
      function: {
        name: tc.function.name,
        arguments: tc.function.arguments,
      },
    };
  }
}
