import * as Dialog from '@radix-ui/react-dialog';
import {
  BriefcaseBusiness,
  ClipboardCheck,
  Search,
  SquareTerminal,
  Trophy,
  X,
} from 'lucide-react';
import React, { useEffect, useSyncExternalStore, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { MissionScript } from '@shared/types';
import { gameState } from '../services/gameState';
import { cn } from '../lib/cn';
import { MeetingUI } from './MeetingUI';
import { ResearchTerminal } from './ResearchTerminal';
import { SolutionBuilder } from './SolutionBuilder';

type OverlayType = 'solution' | 'research' | 'meeting' | null;

function useGameSnapshot() {
  return useSyncExternalStore(gameState.subscribe, gameState.getSnapshot);
}

function phaseLabel(phase: string | null) {
  switch (phase) {
    case 'briefing':
      return 'Briefing';
    case 'gathering':
      return 'Intel Gathering';
    case 'designing':
      return 'Solution Design';
    case 'reviewing':
      return 'Director Review';
    case 'presenting':
      return 'Client Meeting';
    case 'scored':
      return 'Scoring';
    default:
      return 'Standby';
  }
}

function checklistForMission(mission: MissionScript | null) {
  const session = gameState.session;
  const lastOutcome = gameState.lastOutcome;

  return [
    {
      label: 'Talk to 2 specialists',
      done: (session?.consultedNpcRoles.length ?? 0) >= 2,
      helper: `${session?.consultedNpcRoles.length ?? 0}/2`,
    },
    {
      label: 'Run 1 research query',
      done: (session?.researchEntries.length ?? 0) >= 1,
      helper: `${session?.researchEntries.length ?? 0}/1`,
    },
    {
      label: 'Draft a solution',
      done: Boolean(session?.proposal),
      helper: session?.proposal ? 'ready' : 'pending',
    },
    {
      label: 'Get director review',
      done: Boolean(session?.directorReviewed),
      helper: session?.directorReviewed ? 'complete' : 'pending',
    },
    {
      label: 'Finish client meeting',
      done: Boolean(session?.outcome || lastOutcome),
      helper: session?.meetingStarted ? 'in progress' : 'locked',
    },
  ];
}

function Panel({
  className,
  children,
}: React.PropsWithChildren<{ className?: string }>) {
  return (
    <section
      className={cn(
        'rounded-2xl border border-slate-700/80 bg-slate-950/96 shadow-lg backdrop-blur-sm',
        className,
      )}
    >
      {children}
    </section>
  );
}

function OverlayShell({
  open,
  onOpenChange,
  title,
  icon,
  children,
  widthClassName,
}: React.PropsWithChildren<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  icon: React.ReactNode;
  widthClassName?: string;
}>) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-slate-950/80" />
        <Dialog.Content asChild>
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 outline-none">
            <div className={cn('w-full rounded-3xl border border-slate-700 bg-slate-950 text-slate-100 shadow-2xl', widthClassName)}>
            <header className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
              <div className="flex items-center gap-3">
                <div className="rounded-xl border border-amber-400/40 bg-amber-400/10 p-2 text-amber-300">
                  {icon}
                </div>
                <div>
                  <Dialog.Title className="text-lg font-semibold">{title}</Dialog.Title>
                  <p className="text-sm text-slate-400">Mission workspace</p>
                </div>
              </div>
              <Dialog.Close asChild>
                <button
                  aria-label="Close overlay"
                  className="rounded-xl border border-slate-700 p-2 text-slate-400 transition-colors hover:border-slate-500 hover:text-slate-100"
                  type="button"
                >
                  <X className="size-4" />
                </button>
              </Dialog.Close>
            </header>
            {children}
          </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function MissionTracker() {
  const snapshot = useGameSnapshot();
  const mission = gameState.activeMission;
  const checklist = checklistForMission(mission);

  if (!mission) {
    return (
      <Panel className="w-[420px] p-5">
        <div className="flex items-center gap-3">
          <div className="rounded-xl border border-amber-400/40 bg-amber-400/10 p-2 text-amber-300">
            <BriefcaseBusiness className="size-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold">No Active Client</h2>
            <p className="text-sm text-slate-400">Walk to Wang Lei and press `E` to pick up the next engagement.</p>
          </div>
        </div>
        <div className="mt-4 rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
          <p className="text-sm text-slate-300">
            Available briefs: <span className="font-semibold text-slate-100 tabular-nums">{snapshot.missions.length}</span>
          </p>
          <p className="mt-2 text-sm text-slate-400">
            This MVP loop is built around one client engagement at a time: brief, research, design, review, then defend the proposal.
          </p>
        </div>
      </Panel>
    );
  }

  return (
    <Panel className="w-[420px] p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase text-amber-300">Active Engagement</p>
          <h2 className="mt-1 text-lg font-semibold">{mission.title}</h2>
          <p className="mt-1 text-sm text-slate-400">{mission.clientName} · {mission.clientIndustry}</p>
        </div>
        <div className="rounded-full border border-amber-400/40 bg-amber-400/10 px-3 py-1 text-xs font-medium text-amber-300">
          {phaseLabel(snapshot.player?.currentPhase ?? null)}
        </div>
      </div>

      <p className="mt-4 text-sm leading-6 text-slate-300">{mission.description}</p>

      <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-3">
          <p className="text-xs uppercase text-slate-500">Target QPS</p>
          <p className="mt-1 text-base font-semibold tabular-nums">{mission.requirements.qpsTarget}</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-3">
          <p className="text-xs uppercase text-slate-500">Max TTFT</p>
          <p className="mt-1 text-base font-semibold tabular-nums">{mission.requirements.maxTTFT}ms</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-3">
          <p className="text-xs uppercase text-slate-500">Budget</p>
          <p className="mt-1 text-base font-semibold tabular-nums">¥{mission.requirements.monthlyBudget.toLocaleString()}</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-3">
          <p className="text-xs uppercase text-slate-500">Domestic Only</p>
          <p className="mt-1 text-base font-semibold">{mission.requirements.requiresDomestic ? 'Required' : 'Flexible'}</p>
        </div>
      </div>

      <div className="mt-4 rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
        <div className="flex items-center gap-2 text-sm font-medium text-slate-100">
          <ClipboardCheck className="size-4 text-amber-300" />
          Current Checklist
        </div>
        <ul className="mt-3 space-y-2 text-sm text-slate-300">
          {checklist.map((item) => (
            <li key={item.label} className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 px-3 py-2">
              <span>{item.label}</span>
              <span className={cn('text-xs uppercase', item.done ? 'text-amber-300' : 'text-slate-500')}>
                {item.helper}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {snapshot.session?.review && (
        <div className="mt-4 rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
          <p className="text-xs uppercase text-slate-500">Director Verdict</p>
          <p className="mt-2 text-sm font-medium text-slate-100">{snapshot.session.review.review.headline}</p>
        </div>
      )}
    </Panel>
  );
}

function IntelPanel() {
  const snapshot = useGameSnapshot();
  const session = snapshot.session;

  return (
    <Panel className="w-[360px] p-5">
      <div className="flex items-center gap-2 text-sm font-medium text-slate-100">
        <SquareTerminal className="size-4 text-amber-300" />
        Mission Intel
      </div>

      <div className="mt-4">
        <p className="text-xs uppercase text-slate-500">Consulted Teammates</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {(session?.consultedNpcRoles.length ?? 0) > 0 ? (
            session?.consultedNpcRoles.map((role) => (
              <span
                key={role}
                className="rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-xs text-slate-200"
              >
                {role.replace('_', ' ')}
              </span>
            ))
          ) : (
            <span className="text-sm text-slate-500">No specialist conversations yet.</span>
          )}
        </div>
      </div>

      <div className="mt-4">
        <p className="text-xs uppercase text-slate-500">Recent Research</p>
        <div className="mt-2 space-y-2">
          {(session?.researchEntries.length ?? 0) > 0 ? (
            session?.researchEntries.slice(0, 3).map((entry) => (
              <div key={`${entry.query}-${entry.timestamp}`} className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                <p className="text-sm text-slate-100">{entry.query}</p>
                <p className="mt-1 line-clamp-2 text-xs text-slate-500">{entry.summary}</p>
              </div>
            ))
          ) : (
            <div className="rounded-xl border border-dashed border-slate-800 px-3 py-4 text-sm text-slate-500">
              Press `R` to open the research terminal and build your evidence base.
            </div>
          )}
        </div>
      </div>
    </Panel>
  );
}

function ControlPanel() {
  const controls = [
    { key: 'E', label: 'Talk to nearby teammate' },
    { key: 'R', label: 'Open research terminal' },
    { key: 'TAB', label: 'Open solution builder' },
    { key: 'ESC', label: 'Close current overlay' },
  ];

  return (
    <Panel className="w-80 p-5">
      <p className="text-xs font-medium uppercase text-amber-300">Field Controls</p>
      <ul className="mt-3 space-y-2 text-sm text-slate-300">
        {controls.map((control) => (
          <li key={control.key} className="flex items-center justify-between rounded-xl border border-slate-800 px-3 py-2">
            <span>{control.label}</span>
            <kbd className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-xs font-medium text-slate-100">
              {control.key}
            </kbd>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function ScoreOverlay({
  onOpenChange,
}: {
  onOpenChange: (open: boolean) => void;
}) {
  const snapshot = useGameSnapshot();
  const outcome = snapshot.lastOutcome;

  if (!outcome) {
    return null;
  }

  const items = [
    ['Technical Fit', outcome.score.technicalFit],
    ['Cost Reasoning', outcome.score.costReasoning],
    ['Presentation', outcome.score.presentationPerformance],
    ['Research Depth', outcome.score.researchDepth],
  ] as const;

  return (
    <OverlayShell
      open={Boolean(outcome)}
      onOpenChange={onOpenChange}
      title="Mission Debrief"
      icon={<Trophy className="size-5" />}
      widthClassName="max-w-4xl"
    >
      <div className="grid gap-6 p-6 lg:grid-cols-[280px,1fr]">
        <div className="rounded-3xl border border-amber-400/30 bg-amber-400/10 p-6 text-center">
          <p className="text-xs uppercase text-amber-300">Final Rating</p>
          <p className="mt-3 text-6xl font-semibold text-amber-200">{outcome.score.rating}</p>
          <p className="mt-3 text-3xl font-semibold tabular-nums text-slate-100">{outcome.score.total}/100</p>
          <p className="mt-2 text-sm text-slate-300">LLM-scored meeting, deterministic technical and cost checks.</p>
        </div>

        <div className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2">
            {items.map(([label, value]) => (
              <div key={label} className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
                <p className="text-xs uppercase text-slate-500">{label}</p>
                <p className="mt-2 text-2xl font-semibold tabular-nums text-slate-100">{value}/25</p>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
            <p className="text-sm font-medium text-slate-100">Director Debrief</p>
            <p className="mt-2 text-sm leading-6 text-slate-300">{outcome.score.feedback}</p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
              <p className="text-sm font-medium text-slate-100">What Worked</p>
              <ul className="mt-3 space-y-2 text-sm text-slate-300">
                {outcome.strengths.map((item) => (
                  <li key={item} className="rounded-xl border border-slate-800 px-3 py-2">{item}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
              <p className="text-sm font-medium text-slate-100">What To Tighten</p>
              <ul className="mt-3 space-y-2 text-sm text-slate-300">
                {outcome.risks.map((item) => (
                  <li key={item} className="rounded-xl border border-slate-800 px-3 py-2">{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </OverlayShell>
  );
}

function ReactOverlay() {
  const snapshot = useGameSnapshot();
  const [activeOverlay, setActiveOverlay] = useState<OverlayType>(null);
  const [meetingData, setMeetingData] = useState<{ missionId: string; proposalSummary: string } | null>(null);

  useEffect(() => {
    const handleOpen = (event: Event) => {
      const customEvent = event as CustomEvent<{ type: OverlayType }>;
      setActiveOverlay(customEvent.detail.type);
    };
    const handleClose = () => setActiveOverlay(null);
    const handleMeeting = (event: Event) => {
      const customEvent = event as CustomEvent<{ missionId: string; proposalSummary: string }>;
      setMeetingData(customEvent.detail);
      setActiveOverlay('meeting');
    };

    window.addEventListener('overlay:open', handleOpen);
    window.addEventListener('overlay:close', handleClose);
    window.addEventListener('overlay:meeting', handleMeeting);

    return () => {
      window.removeEventListener('overlay:open', handleOpen);
      window.removeEventListener('overlay:close', handleClose);
      window.removeEventListener('overlay:meeting', handleMeeting);
    };
  }, []);

  useEffect(() => {
    if (!activeOverlay) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        window.dispatchEvent(new Event('overlay:close'));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeOverlay]);

  return (
    <div
      className="pointer-events-none absolute inset-0 z-10 min-h-dvh"
      style={{
        paddingTop: 'max(16px, env(safe-area-inset-top))',
        paddingRight: 'max(16px, env(safe-area-inset-right))',
        paddingBottom: 'max(16px, env(safe-area-inset-bottom))',
        paddingLeft: 'max(16px, env(safe-area-inset-left))',
      }}
    >
      <div className="flex h-full flex-col justify-between gap-4 p-4">
        <div className="flex items-start justify-between gap-4">
          <div className="pointer-events-auto">
            <MissionTracker />
          </div>
          <div className="pointer-events-auto">
            <ControlPanel />
          </div>
        </div>
        <div className="pointer-events-auto">
          <IntelPanel />
        </div>
      </div>

      <OverlayShell
        open={activeOverlay === 'solution'}
        onOpenChange={(open) => !open && window.dispatchEvent(new Event('overlay:close'))}
        title="Solution Builder"
        icon={<ClipboardCheck className="size-5" />}
        widthClassName="max-w-6xl"
      >
        <SolutionBuilder onClose={() => window.dispatchEvent(new Event('overlay:close'))} />
      </OverlayShell>

      <OverlayShell
        open={activeOverlay === 'research'}
        onOpenChange={(open) => !open && window.dispatchEvent(new Event('overlay:close'))}
        title="Research Terminal"
        icon={<Search className="size-5" />}
        widthClassName="max-w-5xl"
      >
        <ResearchTerminal onClose={() => window.dispatchEvent(new Event('overlay:close'))} />
      </OverlayShell>

      <OverlayShell
        open={activeOverlay === 'meeting' && Boolean(meetingData)}
        onOpenChange={(open) => !open && window.dispatchEvent(new Event('overlay:close'))}
        title="Client Meeting"
        icon={<BriefcaseBusiness className="size-5" />}
        widthClassName="max-w-5xl"
      >
        {meetingData && (
          <MeetingUI
            missionId={meetingData.missionId}
            proposalSummary={meetingData.proposalSummary}
            onClose={() => window.dispatchEvent(new Event('overlay:close'))}
          />
        )}
      </OverlayShell>

      {snapshot.lastOutcome && (
        <ScoreOverlay
          onOpenChange={(open) => {
            if (!open) {
              gameState.clearOutcome();
            }
          }}
        />
      )}
    </div>
  );
}

export function mountReactOverlay() {
  const container = document.getElementById('react-overlay');
  if (container) {
    createRoot(container).render(<ReactOverlay />);
  }
}
