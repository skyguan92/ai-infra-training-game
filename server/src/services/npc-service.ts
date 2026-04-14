import type { LLMAdapter, LLMResponse, LLMStreamChunk } from './llm-adapter.js';
import type { KnowledgeRetriever, SearchResult } from '../knowledge/retriever.js';
import type { NPCRole, LLMMessage, LLMToolDefinition, DialogResponse } from '../types.js';
import { NPC_PERSONAS } from '../data/npc-personas.js';
import { buildMissionContext } from './mission-context.js';

const MAX_TOOL_ROUNDS = 3;
const MAX_HISTORY_MESSAGES = 20;

const SEARCH_DOCS_TOOL: LLMToolDefinition = {
  type: 'function',
  function: {
    name: 'search_docs',
    description: 'Search the knowledge base for relevant technical documents',
    parameters: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Search query',
        },
      },
      required: ['query'],
    },
  },
};

export class NPCService {
  private llm: LLMAdapter;
  private retriever: KnowledgeRetriever;
  private conversationHistory: Map<string, LLMMessage[]>;

  constructor(llm: LLMAdapter, retriever: KnowledgeRetriever) {
    this.llm = llm;
    this.retriever = retriever;
    this.conversationHistory = new Map();
  }

  async chat(
    npcRole: NPCRole,
    playerMessage: string,
    missionId: string | null,
  ): Promise<DialogResponse> {
    // 1. Get NPC persona
    const persona = NPC_PERSONAS[npcRole];
    if (!persona) {
      throw new Error(`Unknown NPC role: ${npcRole}`);
    }

    // 2. Build messages array
    const history = this.conversationHistory.get(npcRole) ?? [];

    const systemMessage: LLMMessage = {
      role: 'system',
      content: missionId
        ? `${persona.systemPrompt}\n\n[Active Mission]\n${buildMissionContext(missionId)}`
        : persona.systemPrompt,
    };

    const playerMsg: LLMMessage = {
      role: 'user',
      content: playerMessage,
    };

    const messages: LLMMessage[] = [systemMessage, ...history, playerMsg];

    // 3. Call LLM with tools, looping for tool calls
    const allSearchResults: SearchResult[] = [];
    let response: LLMResponse;
    let rounds = 0;

    response = await this.llm.chatWithTools(messages, [SEARCH_DOCS_TOOL], {
      temperature: 0.3,
      maxTokens: 280,
    });
    rounds++;

    while (response.toolCalls.length > 0 && rounds <= MAX_TOOL_ROUNDS) {
      // Add the assistant message (with tool calls) to messages
      const assistantMsg: LLMMessage = {
        role: 'assistant',
        content: response.content,
        toolCalls: response.toolCalls,
        reasoningContent: response.reasoningContent,
      };
      messages.push(assistantMsg);

      // Execute each tool call
      for (const toolCall of response.toolCalls) {
        if (toolCall.function.name === 'search_docs') {
          const args = JSON.parse(toolCall.function.arguments);
          const query: string = args.query;

          const results = this.retriever.search(query, {
            directories: persona.accessibleDirectories,
          });

          allSearchResults.push(...results);

          // Format results as text for the tool response
          const formattedResults = results.length > 0
            ? results
                .map(
                  (r) =>
                    `[${r.filePath}] ${r.title}\n${r.content}`,
                )
                .join('\n\n---\n\n')
            : 'No results found.';

          const toolResponseMsg: LLMMessage = {
            role: 'tool',
            content: formattedResults,
            toolCallId: toolCall.id,
          };
          messages.push(toolResponseMsg);
        }
      }

      // Call LLM again with updated messages
      response = await this.llm.chatWithTools(messages, [SEARCH_DOCS_TOOL], {
        temperature: 0.3,
        maxTokens: 280,
      });
      rounds++;
    }

    // 7. Extract doc references (deduplicated file paths)
    const docReferences = [
      ...new Set(allSearchResults.map((r) => r.filePath)),
    ];

    // 8. Parse suggestions from the response
    const suggestions = parseSuggestions(response.content);

    // 9. Update conversation history
    history.push(playerMsg);
    history.push({
      role: 'assistant',
      content: response.content,
    });

    // 10. Cap history at MAX_HISTORY_MESSAGES
    if (history.length > MAX_HISTORY_MESSAGES) {
      history.splice(0, history.length - MAX_HISTORY_MESSAGES);
    }

    this.conversationHistory.set(npcRole, history);

    // 11. Return dialog response
    return {
      message: response.content,
      docReferences,
      suggestions,
    };
  }

  /**
   * Streaming chat — resolves tool calls non-streaming, then streams the final response.
   * Yields SSE-formatted events: { type: 'token'|'refs'|'done', data }
   */
  async *chatStream(
    npcRole: NPCRole,
    playerMessage: string,
    missionId: string | null,
  ): AsyncIterable<{ type: string; data: string }> {
    const persona = NPC_PERSONAS[npcRole];
    if (!persona) throw new Error(`Unknown NPC role: ${npcRole}`);

    const history = this.conversationHistory.get(npcRole) ?? [];
    const systemMessage: LLMMessage = {
      role: 'system',
      content: missionId
        ? `${persona.systemPrompt}\n\n[Active Mission]\n${buildMissionContext(missionId)}`
        : persona.systemPrompt,
    };
    const playerMsg: LLMMessage = { role: 'user', content: playerMessage };
    const messages: LLMMessage[] = [systemMessage, ...history, playerMsg];

    // Resolve tool calls non-streaming first (tool calls need full response to execute)
    const allSearchResults: SearchResult[] = [];
    let response: LLMResponse;
    let rounds = 0;

    response = await this.llm.chatWithTools(messages, [SEARCH_DOCS_TOOL], {
      temperature: 0.3,
      maxTokens: 280,
    });
    rounds++;

    while (response.toolCalls.length > 0 && rounds <= MAX_TOOL_ROUNDS) {
      const assistantMsg: LLMMessage = {
        role: 'assistant',
        content: response.content,
        toolCalls: response.toolCalls,
        reasoningContent: response.reasoningContent,
      };
      messages.push(assistantMsg);

      for (const toolCall of response.toolCalls) {
        if (toolCall.function.name === 'search_docs') {
          const args = JSON.parse(toolCall.function.arguments);
          const results = this.retriever.search(args.query, {
            directories: persona.accessibleDirectories,
          });
          allSearchResults.push(...results);

          const formattedResults = results.length > 0
            ? results.map((r) => `[${r.filePath}] ${r.title}\n${r.content}`).join('\n\n---\n\n')
            : 'No results found.';

          messages.push({ role: 'tool', content: formattedResults, toolCallId: toolCall.id });
        }
      }

      response = await this.llm.chatWithTools(messages, [SEARCH_DOCS_TOOL], {
        temperature: 0.3,
        maxTokens: 280,
      });
      rounds++;
    }

    // If tool calls resolved to a final response (non-streaming), or no streaming support
    const docReferences = [...new Set(allSearchResults.map((r) => r.filePath))];

    if (!this.llm.chatStream || response.toolCalls.length > 0) {
      // Fallback: yield entire response at once
      yield { type: 'token', data: response.content };
      yield { type: 'refs', data: JSON.stringify(docReferences) };
      yield { type: 'done', data: '' };
    } else {
      // Stream the final response (no more tool calls)
      let fullContent = '';
      for await (const chunk of this.llm.chatStream(messages, [], {
        temperature: 0.3,
        maxTokens: 280,
      })) {
        if (chunk.type === 'content' && chunk.content) {
          fullContent += chunk.content;
          yield { type: 'token', data: chunk.content };
        }
      }
      yield { type: 'refs', data: JSON.stringify(docReferences) };
      const suggestions = parseSuggestions(fullContent);
      yield { type: 'suggestions', data: JSON.stringify(suggestions) };
      yield { type: 'done', data: '' };

      // Update history with full response
      history.push(playerMsg);
      history.push({ role: 'assistant', content: fullContent });
      if (history.length > MAX_HISTORY_MESSAGES) {
        history.splice(0, history.length - MAX_HISTORY_MESSAGES);
      }
      this.conversationHistory.set(npcRole, history);
      return;
    }

    // Update history for non-streaming path
    const suggestions = parseSuggestions(response.content);
    yield { type: 'suggestions', data: JSON.stringify(suggestions) };
    history.push(playerMsg);
    history.push({ role: 'assistant', content: response.content });
    if (history.length > MAX_HISTORY_MESSAGES) {
      history.splice(0, history.length - MAX_HISTORY_MESSAGES);
    }
    this.conversationHistory.set(npcRole, history);
  }
}

/**
 * Parse follow-up suggestions from the end of a response.
 * Looks for lines starting with "- " or numbered items (e.g., "1. ").
 */
function parseSuggestions(content: string): string[] {
  const lines = content.split('\n');
  const suggestions: string[] = [];

  // Scan from the end to find consecutive suggestion lines
  for (let i = lines.length - 1; i >= 0; i--) {
    const trimmed = lines[i].trim();
    if (!trimmed) continue; // skip empty lines

    const bulletMatch = trimmed.match(/^[-*]\s+(.+)/);
    const numberMatch = trimmed.match(/^\d+[.)]\s+(.+)/);

    if (bulletMatch) {
      suggestions.unshift(bulletMatch[1]);
    } else if (numberMatch) {
      suggestions.unshift(numberMatch[1]);
    } else {
      // Stop when we hit a non-suggestion line
      break;
    }
  }

  return suggestions;
}
