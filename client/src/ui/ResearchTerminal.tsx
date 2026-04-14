import { ArrowUpRight, BookOpenText, Search } from 'lucide-react';
import React, { useState, useSyncExternalStore } from 'react';
import { gameState } from '../services/gameState';
import { api } from '../services/api';

interface Props {
  onClose: () => void;
}

const QUICK_QUERIES = [
  '客户要求高吞吐低时延，vLLM 和 TensorRT-LLM 怎么选？',
  '如果预算压在 20 万/月以内，推荐什么 GPU 配置？',
  '客户追问高可用和流量峰值，应该怎么回答？',
];

function useGameSnapshot() {
  return useSyncExternalStore(gameState.subscribe, gameState.getSnapshot);
}

export function ResearchTerminal({ onClose }: Props) {
  const snapshot = useGameSnapshot();
  const mission = gameState.activeMission;
  const session = snapshot.session;
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSearch = async (nextQuery: string) => {
    if (!nextQuery.trim() || !snapshot.player) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await api.research(nextQuery, snapshot.player.id, gameState.currentMissionId);
      gameState.recordResearch({
        query: nextQuery,
        summary: result.summary,
        sources: result.sources,
        timestamp: result.timestamp ?? Date.now(),
      });
      setQuery('');
    } catch {
      setError('Research request failed. Verify the backend and LLM connection.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid gap-6 p-6 lg:grid-cols-[360px,1fr]">
      <section className="rounded-3xl border border-slate-800 bg-slate-900/80 p-5">
        <div className="flex items-center gap-2 text-sm font-medium text-slate-100">
          <Search className="size-4 text-amber-300" />
          Mission Query
        </div>
        <p className="mt-3 text-sm text-slate-400">
          {mission
            ? `Ground the next design choice for ${mission.clientName}.`
            : 'Search the knowledge base for AI infra facts you can reuse in the pitch.'}
        </p>

        <div className="mt-5 space-y-3">
          <textarea
            className="min-h-32 w-full rounded-2xl border border-slate-800 bg-slate-950/70 px-4 py-3 text-sm text-slate-100 outline-none placeholder:text-slate-500 focus:border-amber-400/60"
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Ask a precise question: budget trade-offs, domestic hardware, failover, framework fit..."
            value={query}
          />
          <button
            className="w-full rounded-2xl border border-amber-400/60 bg-amber-400/10 px-4 py-3 text-sm font-medium text-amber-100 hover:bg-amber-400/15"
            disabled={loading}
            onClick={() => handleSearch(query)}
            type="button"
          >
            {loading ? 'Searching with LLM...' : 'Run Research Query'}
          </button>
          {error && <p className="text-sm text-amber-300">{error}</p>}
        </div>

        <div className="mt-6">
          <p className="text-xs uppercase text-slate-500">Suggested prompts</p>
          <div className="mt-3 space-y-2">
            {QUICK_QUERIES.map((item) => (
              <button
                key={item}
                className="w-full rounded-2xl border border-slate-800 bg-slate-950/70 px-4 py-3 text-left text-sm text-slate-300 hover:border-slate-600"
                onClick={() => handleSearch(item)}
                type="button"
              >
                {item}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="rounded-3xl border border-slate-800 bg-slate-900/80 p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-sm font-medium text-slate-100">
              <BookOpenText className="size-4 text-amber-300" />
              Research Log
            </div>
            <p className="mt-1 text-sm text-slate-400">
              Every query becomes reusable evidence for your next director review and client meeting.
            </p>
          </div>
          <button
            className="rounded-2xl border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:border-slate-500"
            onClick={onClose}
            type="button"
          >
            Close
          </button>
        </div>

        {(session?.researchEntries.length ?? 0) === 0 ? (
          <div className="mt-6 rounded-3xl border border-dashed border-slate-800 px-5 py-10 text-center">
            <p className="text-base font-medium text-slate-100">No research logged yet</p>
            <p className="mt-2 text-sm text-slate-400">Ask one sharp question to create the evidence base for your proposal.</p>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            {session?.researchEntries.map((entry) => (
              <article key={`${entry.query}-${entry.timestamp}`} className="rounded-3xl border border-slate-800 bg-slate-950/70 p-5">
                <p className="text-xs uppercase text-amber-300">Query</p>
                <h3 className="mt-2 text-base font-semibold text-slate-100">{entry.query}</h3>
                <p className="mt-4 text-sm leading-6 text-slate-300">{entry.summary}</p>

                <div className="mt-4">
                  <p className="text-xs uppercase text-slate-500">Grounding Sources</p>
                  <div className="mt-3 space-y-2">
                    {entry.sources.map((source) => (
                      <div key={`${entry.query}-${source.url}`} className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-sm font-medium text-slate-100">{source.title}</p>
                          <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                            {source.url}
                            <ArrowUpRight className="size-3" />
                          </span>
                        </div>
                        <p className="mt-2 text-sm text-slate-400">{source.snippet}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
