import { CircleDot, Send, ShieldAlert } from 'lucide-react';
import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { api } from '../services/api';
import { gameState } from '../services/gameState';

interface MeetingProps {
  missionId: string;
  proposalSummary: string;
  onClose: () => void;
}

interface Turn {
  role: 'client' | 'player';
  message: string;
}

function useGameSnapshot() {
  return useSyncExternalStore(gameState.subscribe, gameState.getSnapshot);
}

export function MeetingUI({ missionId, proposalSummary, onClose }: MeetingProps) {
  const snapshot = useGameSnapshot();
  const session = snapshot.session;
  const mission = gameState.activeMission;
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    gameState.markMeetingStarted();
    api.startMeeting(missionId, proposalSummary)
      .then((response) => {
        setTurns([{ role: 'client', message: response.message }]);
        setLoading(false);
      })
      .catch(() => {
        setTurns([{ role: 'client', message: 'Client meeting failed to start. Verify the backend and LLM connection.' }]);
        setLoading(false);
      });
  }, [missionId, proposalSummary]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [turns, loading]);

  const handleSend = async () => {
    if (!input.trim() || loading) {
      return;
    }

    const playerMessage = input.trim();
    setTurns((current) => [...current, { role: 'player', message: playerMessage }]);
    setInput('');
    setError(null);
    setLoading(true);

    try {
      const response = await api.meetingRespond(missionId, playerMessage);
      setTurns((current) => [...current, { role: 'client', message: response.message }]);
    } catch {
      setError('The client did not respond. Retry after checking the connection.');
    } finally {
      setLoading(false);
    }
  };

  const handleComplete = async () => {
    if (!snapshot.player || !session?.proposal) {
      setError('Cannot score meeting without an active player and proposal.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const outcome = await api.completeMeeting(
        snapshot.player.id,
        missionId,
        session.proposal,
        session.consultedNpcRoles,
        session.directorReviewed,
      );

      gameState.completeMission(outcome, outcome.player);
      onClose();
    } catch {
      setError('Scoring failed. The meeting transcript could not be evaluated.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid gap-6 p-6 lg:grid-cols-[1fr,280px]">
      <section className="flex min-h-[70vh] flex-col rounded-3xl border border-slate-800 bg-slate-900/80">
        <header className="border-b border-slate-800 px-5 py-4">
          <p className="text-xs uppercase text-amber-300">Live Client Conversation</p>
          <h3 className="mt-1 text-xl font-semibold text-slate-100">{mission?.clientName ?? 'Client'} challenge session</h3>
          <p className="mt-1 text-sm text-slate-400">
            Keep answers crisp, numerical, and tied to the customer’s risk profile.
          </p>
        </header>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
          {turns.map((turn, index) => (
            <div
              key={`${turn.role}-${index}`}
              className={`flex ${turn.role === 'client' ? 'justify-start' : 'justify-end'}`}
            >
              <div className={`max-w-[80%] rounded-3xl border px-4 py-3 ${
                turn.role === 'client'
                  ? 'border-slate-700 bg-slate-950/80 text-slate-100'
                  : 'border-amber-400/40 bg-amber-400/10 text-slate-100'
              }`}>
                <p className="mb-2 text-xs uppercase text-slate-500">{turn.role === 'client' ? 'Client' : 'You'}</p>
                <p className="text-sm leading-6">{turn.message}</p>
              </div>
            </div>
          ))}

          {loading && (
            <div className="rounded-3xl border border-slate-800 bg-slate-950/70 px-4 py-3 text-sm text-slate-400">
              Client is thinking through your last answer...
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        <div className="border-t border-slate-800 px-5 py-4">
          <div className="flex gap-3">
            <textarea
              className="min-h-24 flex-1 rounded-2xl border border-slate-800 bg-slate-950/70 px-4 py-3 text-sm text-slate-100 outline-none placeholder:text-slate-500 focus:border-amber-400/60"
              disabled={loading || submitting}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
                  event.preventDefault();
                  void handleSend();
                }
              }}
              placeholder="Answer with numbers, trade-offs, and rollout logic. Ctrl/Cmd + Enter to send."
              value={input}
            />
            <button
              className="self-end rounded-2xl border border-amber-400/60 bg-amber-400/10 px-4 py-3 text-sm font-medium text-amber-100 hover:bg-amber-400/15 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={loading || submitting || !input.trim()}
              onClick={() => void handleSend()}
              type="button"
            >
              <span className="flex items-center gap-2">
                <Send className="size-4" />
                Send
              </span>
            </button>
          </div>

          {error && (
            <p className="mt-3 text-sm text-amber-300">{error}</p>
          )}
        </div>
      </section>

      <aside className="space-y-4">
        <section className="rounded-3xl border border-slate-800 bg-slate-900/80 p-5">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-100">
            <CircleDot className="size-4 text-amber-300" />
            Meeting Goals
          </div>
          <ul className="mt-4 space-y-2 text-sm text-slate-300">
            <li className="rounded-2xl border border-slate-800 px-3 py-3">Defend the proposed hardware and framework with numbers.</li>
            <li className="rounded-2xl border border-slate-800 px-3 py-3">Explain budget logic without sounding hand-wavy.</li>
            <li className="rounded-2xl border border-slate-800 px-3 py-3">Answer objections directly and tie back to rollout risk.</li>
          </ul>
        </section>

        <section className="rounded-3xl border border-slate-800 bg-slate-900/80 p-5">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-100">
            <ShieldAlert className="size-4 text-amber-300" />
            Challenge Prompts
          </div>
          <div className="mt-4 space-y-2 text-sm text-slate-300">
            {(mission?.challengeQuestions ?? []).map((question) => (
              <div key={question} className="rounded-2xl border border-slate-800 px-3 py-3">
                {question}
              </div>
            ))}
          </div>
        </section>

        <button
          className="w-full rounded-2xl border border-amber-400/60 bg-amber-400/10 px-4 py-3 text-sm font-medium text-amber-100 hover:bg-amber-400/15 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={loading || submitting || turns.filter((turn) => turn.role === 'player').length < 2}
          onClick={() => void handleComplete()}
          type="button"
        >
          {submitting ? 'Scoring meeting...' : 'Finish Meeting and Get Score'}
        </button>
      </aside>
    </div>
  );
}
