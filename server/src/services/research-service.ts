import type { LLMAdapter } from './llm-adapter.js';
import type { KnowledgeRetriever } from '../knowledge/retriever.js';
import { buildMissionContext } from './mission-context.js';

export interface ResearchSearchResult {
  summary: string;
  sources: { title: string; url: string; snippet: string }[];
}

/**
 * ResearchService — wraps LLM to simulate web research for the player.
 *
 * Currently a stub that uses the LLM's knowledge; will be enhanced
 * later with actual web search APIs.
 */
export class ResearchService {
  private llm: LLMAdapter;
  private retriever: KnowledgeRetriever;

  constructor(llm: LLMAdapter, retriever: KnowledgeRetriever) {
    this.llm = llm;
    this.retriever = retriever;
  }

  async search(query: string, missionId: string | null): Promise<ResearchSearchResult> {
    const docs = this.retriever.search(query, { topN: 4 });
    const sources = docs.map((doc) => ({
      title: doc.title || doc.filePath,
      url: doc.filePath,
      snippet: doc.content.slice(0, 220).replace(/\s+/g, ' ').trim(),
    }));

    const contextBlock = docs.length > 0
      ? docs.map((doc, index) => {
          return [
            `Source ${index + 1}: ${doc.title || doc.filePath}`,
            `Path: ${doc.filePath}`,
            doc.content,
          ].join('\n');
        }).join('\n\n---\n\n')
      : 'No grounded documents were retrieved from the knowledge base.';

    const response = await this.llm.chat(
      [
        {
          role: 'system',
          content:
            'You are a research assistant for an AI infrastructure pre-sales game. ' +
            'Use the provided knowledge snippets to answer the player. ' +
            'Keep the answer grounded, concise, and actionable. ' +
            'Structure the response as: 1 short summary paragraph, then 3 bullets with implications for the current deal. ' +
            'Do not invent sources or claims that are not supported by the snippets.',
        },
        {
          role: 'user',
          content: [
            `Research question: ${query}`,
            '',
            `[Mission Context]`,
            buildMissionContext(missionId),
            '',
            `[Knowledge Snippets]`,
            contextBlock,
          ].join('\n'),
        },
      ],
      {
        temperature: 0.2,
        maxTokens: 420,
      },
    );

    return {
      summary: response.content,
      sources,
    };
  }
}
