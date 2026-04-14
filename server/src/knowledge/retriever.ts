import type { DocChunk } from './loader.js';

export interface SearchResult {
  filePath: string;
  title: string;
  content: string;
  score: number;
}

/**
 * Tokenize text into lowercase terms, splitting on whitespace and punctuation.
 */
function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[\s\p{P}]+/u)
    .filter((t) => t.length > 0);
}

/**
 * BM25-lite knowledge retriever that scores documents against a query
 * using term frequency (with diminishing returns), IDF, and title boosting.
 */
export class KnowledgeRetriever {
  private docs: DocChunk[];
  private totalDocs: number;
  /** Pre-computed token sets for each document's content (lowercase). */
  private docTokens: string[][];
  /** Pre-computed token sets for each document's title (lowercase). */
  private titleTokens: Set<string>[];
  /** Map from term -> number of documents containing that term. */
  private docFreq: Map<string, number>;

  constructor(docs: DocChunk[]) {
    this.docs = docs;
    this.totalDocs = docs.length;

    // Pre-compute tokens for each document
    this.docTokens = docs.map((d) => tokenize(d.content));
    this.titleTokens = docs.map((d) => new Set(tokenize(d.title)));

    // Build document frequency map
    this.docFreq = new Map();
    for (const tokens of this.docTokens) {
      const uniqueTerms = new Set(tokens);
      for (const term of uniqueTerms) {
        this.docFreq.set(term, (this.docFreq.get(term) ?? 0) + 1);
      }
    }

    // Also include title tokens in doc frequency
    for (const titleSet of this.titleTokens) {
      for (const term of titleSet) {
        // Only add if not already counted from content
        // (title terms may also appear in content; we already counted those)
        // We check the content tokens for this doc — but docFreq is global,
        // so we just ensure title-only terms are also counted.
        // Simplification: rebuild docFreq considering both content + title.
      }
    }

    // Rebuild docFreq properly: a doc "contains" a term if it appears in content OR title
    this.docFreq = new Map();
    for (let i = 0; i < this.docs.length; i++) {
      const allTerms = new Set([...this.docTokens[i], ...this.titleTokens[i]]);
      for (const term of allTerms) {
        this.docFreq.set(term, (this.docFreq.get(term) ?? 0) + 1);
      }
    }
  }

  /**
   * Search the knowledge base for documents matching the query.
   *
   * @param query - The search query string
   * @param options.directories - If provided, only search docs whose filePath starts with one of these prefixes
   * @param options.topN - Maximum number of results to return (default: 3)
   * @returns Array of SearchResult sorted by score descending
   */
  search(
    query: string,
    options?: { directories?: string[]; topN?: number },
  ): SearchResult[] {
    const queryTerms = tokenize(query);
    if (queryTerms.length === 0) {
      return [];
    }

    const topN = options?.topN ?? 3;
    const directories = options?.directories;

    const scored: SearchResult[] = [];

    for (let i = 0; i < this.docs.length; i++) {
      const doc = this.docs[i];

      // Directory scoping: skip docs that don't match any of the specified directory prefixes
      if (directories && directories.length > 0) {
        const matches = directories.some((dir) => doc.filePath.startsWith(dir));
        if (!matches) continue;
      }

      const contentTokens = this.docTokens[i];
      const titleSet = this.titleTokens[i];

      let score = 0;

      for (const term of queryTerms) {
        // Term frequency in content (with diminishing returns)
        const tf = contentTokens.filter((t) => t === term).length;
        const tfScore = Math.sqrt(tf);

        // IDF: log(totalDocs / (docsContainingTerm + 1)), floored at a small positive value
        // so that terms appearing in all docs still contribute (just weakly)
        const df = this.docFreq.get(term) ?? 0;
        const idf = Math.max(Math.log(this.totalDocs / (df + 1)), 0.1);

        // Title boost: if term appears in title, multiply by 2
        const titleBoost = titleSet.has(term) ? 2 : 1;

        score += tfScore * idf * titleBoost;
      }

      if (score > 0) {
        scored.push({
          filePath: doc.filePath,
          title: doc.title,
          content: doc.content,
          score,
        });
      }
    }

    // Sort by score descending
    scored.sort((a, b) => b.score - a.score);

    // Return top N
    return scored.slice(0, topN);
  }
}
