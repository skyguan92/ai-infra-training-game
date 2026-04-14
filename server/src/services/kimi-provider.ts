import OpenAI from 'openai';
import type {
  ChatCompletionMessageParam,
  ChatCompletionTool,
  ChatCompletionMessageToolCall,
} from 'openai/resources/chat/completions.js';
import type { LLMMessage, LLMToolDefinition, LLMToolCall } from '../types.js';
import type { LLMAdapter, LLMChatOptions, LLMResponse } from './llm-adapter.js';

const KIMI_BASE_URL = 'https://api.moonshot.cn/v1';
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

    this.client = new OpenAI({
      apiKey,
      baseURL: KIMI_BASE_URL,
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

    return {
      content: choice.message.content ?? '',
      toolCalls: rawToolCalls.map((tc: ChatCompletionMessageToolCall) => this.mapToolCall(tc)),
    };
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
        return {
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
