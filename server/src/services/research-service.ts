import type { LLMAdapter } from './llm-adapter.js';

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

  constructor(llm: LLMAdapter) {
    this.llm = llm;
  }

  async search(query: string): Promise<ResearchSearchResult> {
    const response = await this.llm.chat([
      {
        role: 'system',
        content:
          'You are a research assistant. Summarize what you know about the following topic. ' +
          'Return factual information about AI inference infrastructure. ' +
          'Format your response as a clear, concise summary.',
      },
      {
        role: 'user',
        content: query,
      },
    ]);

    return {
      summary: response.content,
      sources: [],
    };
  }
}
