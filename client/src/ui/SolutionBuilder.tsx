import { AlertTriangle, BadgeCheck, Cpu, FileSearch2, MessageSquareText, Rocket } from 'lucide-react';
import React, { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import type { ProposalConfig, ProposalEstimate } from '@shared/types';
import { cn } from '../lib/cn';
import { api } from '../services/api';
import { gameState } from '../services/gameState';

const HARDWARE_OPTIONS = [
  { id: 'nvidia_a100_80gb', name: 'NVIDIA A100 80GB', note: 'Balanced, proven, enterprise-safe' },
  { id: 'nvidia_h100_80gb', name: 'NVIDIA H100 80GB', note: 'Higher throughput at a premium' },
  { id: 'nvidia_b200', name: 'NVIDIA B200', note: 'Max performance, expensive bet' },
  { id: 'amd_mi300x', name: 'AMD MI300X', note: 'Strong capacity, broader vendor mix' },
  { id: 'huawei_ascend_910c', name: 'Huawei Ascend 910C', note: 'Domestic-compliance friendly' },
  { id: 'cambricon_590', name: 'Cambricon MLU590', note: 'Domestic option for lower scale' },
];

const FRAMEWORK_OPTIONS = [
  { id: 'vllm', name: 'vLLM', note: 'General-purpose, familiar choice' },
  { id: 'tensorrt_llm', name: 'TensorRT-LLM', note: 'Aggressive NVIDIA optimization' },
  { id: 'sglang', name: 'SGLang', note: 'Fast orchestration, flexible serving' },
  { id: 'mindspore', name: 'MindSpore', note: 'Domestic stack alignment' },
];

interface Props {
  onClose: () => void;
}

function useGameSnapshot() {
  return useSyncExternalStore(gameState.subscribe, gameState.getSnapshot);
}

function metricState(
  estimate: ProposalEstimate | null,
  currentMission = gameState.activeMission,
) {
  if (!estimate || !currentMission) {
    return {
      qpsOk: false,
      ttftOk: false,
      budgetOk: false,
    };
  }

  return {
    qpsOk: estimate.estimatedQPS >= currentMission.requirements.qpsTarget,
    ttftOk: estimate.estimatedTTFT <= currentMission.requirements.maxTTFT,
    budgetOk: estimate.monthlyCost <= currentMission.requirements.monthlyBudget,
  };
}

export function SolutionBuilder({ onClose }: Props) {
  const snapshot = useGameSnapshot();
  const mission = gameState.activeMission;
  const session = snapshot.session;
  const [config, setConfig] = useState<ProposalConfig>(
    session?.proposal ?? {
      hardwareId: 'nvidia_a100_80gb',
      hardwareQuantity: 2,
      frameworkId: 'vllm',
      deploymentMode: 'distributed',
      highlights: '',
    },
  );
  const [estimate, setEstimate] = useState<ProposalEstimate | null>(session?.estimate ?? null);
  const [reviewing, setReviewing] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [estimateError, setEstimateError] = useState<string | null>(null);

  useEffect(() => {
    setConfig(
      session?.proposal ?? {
        hardwareId: 'nvidia_a100_80gb',
        hardwareQuantity: 2,
        frameworkId: 'vllm',
        deploymentMode: 'distributed',
        highlights: '',
      },
    );
    setEstimate(session?.estimate ?? null);
  }, [session?.proposal, session?.estimate]);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      api.estimateSolution(config)
        .then((nextEstimate) => {
          if (cancelled) return;
          setEstimate(nextEstimate);
          setEstimateError(null);
          gameState.setProposal(config, nextEstimate);
        })
        .catch(() => {
          if (cancelled) return;
          setEstimateError('Live estimate unavailable. Check the backend connection.');
        });
    }, 200);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [config]);

  const status = useMemo(() => metricState(estimate, mission), [estimate, mission]);

  const reviewResult = session?.review;

  const handleReview = async () => {
    if (!mission || !estimate) return;

    setReviewing(true);
    setReviewError(null);

    try {
      const result = await api.reviewSolution(
        mission.id,
        config,
        session?.consultedNpcRoles ?? [],
        session?.researchEntries.map((entry) => entry.query) ?? [],
      );
      gameState.setReview(
        {
          technicalFit: result.technicalFit,
          costReasoning: result.costReasoning,
          review: result.review,
        },
        result.estimate,
      );
    } catch {
      setReviewError('Director review failed. Try again after verifying the server is reachable.');
    } finally {
      setReviewing(false);
    }
  };

  const handleMeeting = () => {
    if (!mission) return;
    if (!session?.proposal) {
      setReviewError('Build a solution first. The client meeting requires a concrete proposal.');
      return;
    }
    if (!session.directorReviewed) {
      setReviewError('Get Wang Lei to review the proposal before taking it to the client.');
      return;
    }

    const proposalSummary = [
      `Mission: ${mission.title}`,
      `Hardware: ${config.hardwareId} x${config.hardwareQuantity}`,
      `Framework: ${config.frameworkId}`,
      `Deployment: ${config.deploymentMode}`,
      `Highlights: ${config.highlights || 'None provided.'}`,
      reviewResult ? `Director note: ${reviewResult.review.revisedPitch}` : '',
    ].filter(Boolean).join('\n');

    window.dispatchEvent(new CustomEvent('overlay:meeting', {
      detail: { missionId: mission.id, proposalSummary },
    }));
  };

  if (!mission) {
    return (
      <div className="p-8">
        <div className="rounded-3xl border border-dashed border-slate-700 bg-slate-900/70 p-8 text-center">
          <h3 className="text-xl font-semibold text-slate-100">No active mission</h3>
          <p className="mt-3 text-sm text-slate-400">Pick up a brief from Wang Lei before opening the solution builder.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-6 p-6 lg:grid-cols-[1.1fr,0.9fr]">
      <div className="space-y-6">
        <section className="rounded-3xl border border-slate-800 bg-slate-900/80 p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium uppercase text-amber-300">Client Targets</p>
              <h3 className="mt-2 text-xl font-semibold text-slate-100">{mission.title}</h3>
              <p className="mt-1 text-sm text-slate-400">{mission.clientName} · {mission.clientIndustry}</p>
            </div>
            <div className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-slate-300">
              {mission.requirements.specialNotes}
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <TargetMetric label="QPS target" value={String(mission.requirements.qpsTarget)} ok={status.qpsOk} />
            <TargetMetric label="Max TTFT" value={`${mission.requirements.maxTTFT}ms`} ok={status.ttftOk} />
            <TargetMetric label="Budget" value={`¥${mission.requirements.monthlyBudget.toLocaleString()}`} ok={status.budgetOk} />
          </div>
        </section>

        <section className="rounded-3xl border border-slate-800 bg-slate-900/80 p-5">
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label className="text-xs font-medium uppercase text-slate-500">Hardware</label>
              <div className="mt-3 grid gap-2">
                {HARDWARE_OPTIONS.map((option) => (
                  <button
                    key={option.id}
                    className={cn(
                      'rounded-2xl border px-4 py-3 text-left transition-colors',
                      config.hardwareId === option.id
                        ? 'border-amber-400/60 bg-amber-400/10 text-slate-100'
                        : 'border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-600',
                    )}
                    onClick={() => setConfig((current) => ({ ...current, hardwareId: option.id }))}
                    type="button"
                  >
                    <p className="text-sm font-medium">{option.name}</p>
                    <p className="mt-1 text-xs text-slate-500">{option.note}</p>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-5">
              <div>
                <label className="text-xs font-medium uppercase text-slate-500">Framework</label>
                <div className="mt-3 grid gap-2">
                  {FRAMEWORK_OPTIONS.map((option) => (
                    <button
                      key={option.id}
                      className={cn(
                        'rounded-2xl border px-4 py-3 text-left transition-colors',
                        config.frameworkId === option.id
                          ? 'border-amber-400/60 bg-amber-400/10 text-slate-100'
                          : 'border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-600',
                      )}
                      onClick={() => setConfig((current) => ({ ...current, frameworkId: option.id }))}
                      type="button"
                    >
                      <p className="text-sm font-medium">{option.name}</p>
                      <p className="mt-1 text-xs text-slate-500">{option.note}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-medium uppercase text-slate-500">Node Count</label>
                <div className="mt-3 flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-950/70 p-3">
                  <button
                    aria-label="Decrease hardware quantity"
                    className="rounded-xl border border-slate-700 px-3 py-2 text-sm text-slate-200 hover:border-slate-500"
                    onClick={() => setConfig((current) => ({ ...current, hardwareQuantity: Math.max(1, current.hardwareQuantity - 1) }))}
                    type="button"
                  >
                    -
                  </button>
                  <div className="min-w-14 text-center text-xl font-semibold tabular-nums text-slate-100">
                    {config.hardwareQuantity}
                  </div>
                  <button
                    aria-label="Increase hardware quantity"
                    className="rounded-xl border border-slate-700 px-3 py-2 text-sm text-slate-200 hover:border-slate-500"
                    onClick={() => setConfig((current) => ({ ...current, hardwareQuantity: current.hardwareQuantity + 1 }))}
                    type="button"
                  >
                    +
                  </button>
                  <div className="ml-auto rounded-full border border-slate-800 bg-slate-900 px-3 py-1 text-xs text-slate-400">
                    scale nodes, not wishful thinking
                  </div>
                </div>
              </div>

              <div>
                <label className="text-xs font-medium uppercase text-slate-500">Deployment Mode</label>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {(['single', 'distributed', 'hybrid'] as const).map((mode) => (
                    <button
                      key={mode}
                      className={cn(
                        'rounded-2xl border px-4 py-3 text-sm capitalize transition-colors',
                        config.deploymentMode === mode
                          ? 'border-amber-400/60 bg-amber-400/10 text-slate-100'
                          : 'border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-600',
                      )}
                      onClick={() => setConfig((current) => ({ ...current, deploymentMode: mode }))}
                      type="button"
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5">
            <label className="text-xs font-medium uppercase text-slate-500">Pitch Highlights</label>
            <textarea
              className="mt-3 min-h-28 w-full rounded-2xl border border-slate-800 bg-slate-950/70 px-4 py-3 text-sm text-slate-100 outline-none placeholder:text-slate-500 focus:border-amber-400/60"
              onChange={(event) => setConfig((current) => ({ ...current, highlights: event.target.value }))}
              placeholder="Write the 2-3 reasons this proposal wins: reliability, upgrade path, domestic compliance, rollout speed..."
              value={config.highlights}
            />
          </div>
        </section>
      </div>

      <div className="space-y-6">
        <section className="rounded-3xl border border-slate-800 bg-slate-900/80 p-5">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-100">
            <Cpu className="size-4 text-amber-300" />
            Live Estimate
          </div>

          {estimate ? (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <EstimateMetric label="Monthly cost" value={`¥${estimate.monthlyCost.toLocaleString()}`} state={status.budgetOk ? 'good' : 'bad'} />
              <EstimateMetric label="Estimated QPS" value={estimate.estimatedQPS.toFixed(0)} state={status.qpsOk ? 'good' : 'bad'} />
              <EstimateMetric label="Estimated TTFT" value={`${estimate.estimatedTTFT}ms`} state={status.ttftOk ? 'good' : 'bad'} />
              <EstimateMetric label="Cost / 1K req" value={estimate.costPer1K.toFixed(4)} state="neutral" />
              <EstimateMetric label="Annual TCO" value={`¥${estimate.annualTCO.toLocaleString()}`} state="neutral" className="sm:col-span-2" />
            </div>
          ) : (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="h-24 rounded-2xl border border-slate-800 bg-slate-950/60" />
              ))}
            </div>
          )}

          {estimateError && (
            <p className="mt-3 text-sm text-amber-300">{estimateError}</p>
          )}
        </section>

        <section className="rounded-3xl border border-slate-800 bg-slate-900/80 p-5">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-100">
            <FileSearch2 className="size-4 text-amber-300" />
            Director Review
          </div>

          {reviewResult ? (
            <div className="mt-4 space-y-4">
              <div className={cn(
                'rounded-2xl border p-4',
                reviewResult.review.verdict === 'ready'
                  ? 'border-amber-400/40 bg-amber-400/10'
                  : 'border-slate-700 bg-slate-950/70',
              )}>
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-medium text-slate-100">{reviewResult.review.headline}</p>
                  <span className="rounded-full border border-slate-700 bg-slate-950 px-3 py-1 text-xs uppercase text-slate-300">
                    {reviewResult.review.verdict}
                  </span>
                </div>
                <p className="mt-3 text-sm leading-6 text-slate-300">{reviewResult.review.revisedPitch}</p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <EstimateMetric label="Technical fit" value={`${reviewResult.technicalFit}/25`} state={reviewResult.technicalFit >= 18 ? 'good' : 'bad'} />
                <EstimateMetric label="Cost reasoning" value={`${reviewResult.costReasoning}/25`} state={reviewResult.costReasoning >= 18 ? 'good' : 'bad'} />
              </div>

              <ReviewList
                icon={<BadgeCheck className="size-4 text-amber-300" />}
                items={reviewResult.review.positives}
                title="What the proposal already does well"
              />
              <ReviewList
                icon={<AlertTriangle className="size-4 text-amber-300" />}
                items={reviewResult.review.risks}
                title="What the client will challenge"
              />
              <ReviewList
                icon={<MessageSquareText className="size-4 text-amber-300" />}
                items={reviewResult.review.nextSteps}
                title="How to tighten the pitch"
              />
            </div>
          ) : (
            <div className="mt-4 rounded-2xl border border-dashed border-slate-800 px-4 py-5 text-sm text-slate-400">
              Use research and teammate input, then send the draft to Wang Lei for a real review.
            </div>
          )}

          {reviewError && (
            <p className="mt-3 text-sm text-amber-300">{reviewError}</p>
          )}
        </section>

        <div className="flex flex-wrap gap-3">
          <button
            className="rounded-2xl border border-slate-700 bg-slate-950 px-5 py-3 text-sm font-medium text-slate-100 hover:border-slate-500"
            onClick={handleReview}
            type="button"
          >
            {reviewing ? 'Reviewing with director...' : 'Ask Director to Review'}
          </button>
          <button
            className="rounded-2xl border border-amber-400/60 bg-amber-400/10 px-5 py-3 text-sm font-medium text-amber-100 hover:bg-amber-400/15"
            onClick={handleMeeting}
            type="button"
          >
            <span className="flex items-center gap-2">
              <Rocket className="size-4" />
              Take Proposal to Client
            </span>
          </button>
          <button
            className="rounded-2xl border border-slate-700 px-5 py-3 text-sm font-medium text-slate-300 hover:border-slate-500"
            onClick={onClose}
            type="button"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

function TargetMetric({
  label,
  value,
  ok,
}: {
  label: string;
  value: string;
  ok: boolean;
}) {
  return (
    <div className={cn(
      'rounded-2xl border p-4',
      ok ? 'border-amber-400/40 bg-amber-400/10' : 'border-slate-800 bg-slate-950/70',
    )}>
      <p className="text-xs uppercase text-slate-500">{label}</p>
      <p className="mt-2 text-lg font-semibold tabular-nums text-slate-100">{value}</p>
    </div>
  );
}

function EstimateMetric({
  label,
  value,
  state,
  className,
}: {
  label: string;
  value: string;
  state: 'good' | 'bad' | 'neutral';
  className?: string;
}) {
  return (
    <div className={cn(
      'rounded-2xl border p-4',
      state === 'good'
        ? 'border-amber-400/40 bg-amber-400/10'
        : state === 'bad'
          ? 'border-slate-700 bg-slate-950/70'
          : 'border-slate-800 bg-slate-950/70',
      className,
    )}>
      <p className="text-xs uppercase text-slate-500">{label}</p>
      <p className="mt-2 text-lg font-semibold tabular-nums text-slate-100">{value}</p>
    </div>
  );
}

function ReviewList({
  icon,
  items,
  title,
}: {
  icon: React.ReactNode;
  items: string[];
  title: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
      <div className="flex items-center gap-2 text-sm font-medium text-slate-100">
        {icon}
        {title}
      </div>
      <ul className="mt-3 space-y-2 text-sm text-slate-300">
        {items.map((item) => (
          <li key={item} className="rounded-xl border border-slate-800 px-3 py-2">{item}</li>
        ))}
      </ul>
    </div>
  );
}
