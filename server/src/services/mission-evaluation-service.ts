import type {
  LLMMessage,
  MissionOutcome,
  MissionScore,
  ProposalConfig,
  ProposalReview,
} from '../types.js';
import type { LLMAdapter } from './llm-adapter.js';
import { ScoringService } from './scoring-service.js';
import { buildMissionContextFromScript, getMissionScriptOrThrow } from './mission-context.js';

interface MeetingTranscriptTurn {
  role: 'client' | 'player';
  message: string;
}

interface ReviewResponsePayload {
  verdict: ProposalReview['verdict'];
  headline: string;
  positives: string[];
  risks: string[];
  nextSteps: string[];
  revisedPitch: string;
}

interface PresentationEvaluationPayload {
  presentationPerformance: number;
  feedback: string;
  strengths: string[];
  risks: string[];
}

export class MissionEvaluationService {
  constructor(
    private readonly llm: LLMAdapter,
    private readonly scoringService: ScoringService,
  ) {}

  async reviewProposal(
    missionId: string,
    proposal: ProposalConfig,
    consultedNpcRoles: string[],
    researchQueries: string[],
  ): Promise<{
    estimate: ReturnType<ScoringService['getEstimate']>;
    technicalFit: number;
    costReasoning: number;
    review: ProposalReview;
  }> {
    const mission = getMissionScriptOrThrow(missionId);
    const estimate = this.scoringService.getEstimate(proposal);
    const technicalFit = Math.round(
      this.scoringService.scoreTechnicalFit(proposal, mission.requirements),
    );
    const costReasoning = Math.round(
      this.scoringService.scoreCostReasoning(proposal, mission.requirements),
    );

    const response = await this.llm.chat(
      buildDirectorReviewMessages({
        missionContext: buildMissionContextFromScript(mission),
        proposal,
        estimate,
        technicalFit,
        costReasoning,
        consultedNpcRoles,
        researchQueries,
      }),
      {
        temperature: 0.2,
        maxTokens: 260,
      },
    );

    const parsed = parseJsonObject<ReviewResponsePayload>(response.content);

    return {
      estimate,
      technicalFit,
      costReasoning,
      review: parsed ?? fallbackReview(technicalFit, costReasoning, proposal, estimate),
    };
  }

  async scoreMeeting(params: {
    missionId: string;
    proposal: ProposalConfig;
    transcript: MeetingTranscriptTurn[];
    researchCount: number;
    consultedNpcRoles: string[];
    directorReviewed: boolean;
  }): Promise<MissionOutcome> {
    const mission = getMissionScriptOrThrow(params.missionId);
    const technicalFit = Math.round(
      this.scoringService.scoreTechnicalFit(params.proposal, mission.requirements),
    );
    const costReasoning = Math.round(
      this.scoringService.scoreCostReasoning(params.proposal, mission.requirements),
    );
    const researchDepth = Math.min(
      25,
      params.researchCount * 7
        + new Set(params.consultedNpcRoles).size * 4
        + (params.directorReviewed ? 3 : 0),
    );

    const response = await this.llm.chat(
      buildPresentationMessages({
        missionContext: buildMissionContextFromScript(mission),
        proposal: params.proposal,
        transcript: params.transcript,
      }),
      {
        temperature: 0.2,
        maxTokens: 260,
      },
    );

    const parsed = parseJsonObject<PresentationEvaluationPayload>(response.content);
    const presentationPerformance = clampScore(
      parsed?.presentationPerformance
        ?? Math.min(18, params.transcript.filter((turn) => turn.role === 'player').length * 4),
    );

    const total = technicalFit + costReasoning + researchDepth + presentationPerformance;
    const score: MissionScore = {
      missionId: params.missionId,
      technicalFit,
      costReasoning,
      presentationPerformance,
      researchDepth,
      total,
      rating: this.scoringService.calculateRating(total),
      feedback: parsed?.feedback ?? fallbackFeedback(technicalFit, costReasoning, researchDepth),
    };

    return {
      score,
      strengths: parsed?.strengths?.slice(0, 3) ?? buildStrengths(technicalFit, costReasoning),
      risks: parsed?.risks?.slice(0, 3) ?? buildRisks(technicalFit, costReasoning, researchDepth),
    };
  }
}

function buildDirectorReviewMessages(params: {
  missionContext: string;
  proposal: ProposalConfig;
  estimate: ReturnType<ScoringService['getEstimate']>;
  technicalFit: number;
  costReasoning: number;
  consultedNpcRoles: string[];
  researchQueries: string[];
}): LLMMessage[] {
  return [
    {
      role: 'system',
      content:
        'You are Wang Lei, the Solution Director. Review the proposal like a demanding pre-sales leader. ' +
        'Return JSON only with fields verdict, headline, positives, risks, nextSteps, revisedPitch. ' +
        'verdict must be one of ready, risky, blocked. positives/risks/nextSteps should each contain 2 short strings. ' +
        'Keep headline and revisedPitch tight.',
    },
    {
      role: 'user',
      content: [
        params.missionContext,
        '',
        `[Proposal]`,
        JSON.stringify(params.proposal, null, 2),
        '',
        `[Estimate]`,
        JSON.stringify(params.estimate, null, 2),
        '',
        `[Internal Signals]`,
        `Technical fit score: ${params.technicalFit}/25`,
        `Cost reasoning score: ${params.costReasoning}/25`,
        `Consulted teammates: ${params.consultedNpcRoles.join(', ') || 'none'}`,
        `Research queries: ${params.researchQueries.slice(0, 2).join(' | ') || 'none'}`,
      ].join('\n'),
    },
  ];
}

function buildPresentationMessages(params: {
  missionContext: string;
  proposal: ProposalConfig;
  transcript: MeetingTranscriptTurn[];
}): LLMMessage[] {
  const transcript = params.transcript
    .map((turn, index) => `${index + 1}. ${turn.role.toUpperCase()}: ${turn.message}`)
    .join('\n');

  return [
    {
      role: 'system',
      content:
        'You are evaluating a client meeting in an AI infrastructure pre-sales simulation. ' +
        'Return JSON only with fields presentationPerformance, feedback, strengths, risks. ' +
        'presentationPerformance must be an integer from 0 to 25. feedback is one concise paragraph. ' +
        'strengths and risks should each contain exactly 3 short strings. ' +
        'Score presentation quality based on clarity, directness, handling of objections, and use of mission-specific evidence.',
    },
    {
      role: 'user',
      content: [
        params.missionContext,
        '',
        `[Proposal]`,
        JSON.stringify(params.proposal, null, 2),
        '',
        `[Meeting Transcript]`,
        transcript || 'No transcript available.',
      ].join('\n'),
    },
  ];
}

function parseJsonObject<T>(content: string): T | null {
  const fencedMatch = content.match(/```json\s*([\s\S]*?)```/i);
  const raw = fencedMatch?.[1] ?? content;
  const objectMatch = raw.match(/\{[\s\S]*\}/);
  const candidate = objectMatch?.[0] ?? raw;

  try {
    return JSON.parse(candidate) as T;
  } catch {
    return null;
  }
}

function fallbackReview(
  technicalFit: number,
  costReasoning: number,
  proposal: ProposalConfig,
  estimate: ReturnType<ScoringService['getEstimate']>,
): ProposalReview {
  const combined = technicalFit + costReasoning;
  const verdict: ProposalReview['verdict'] =
    combined >= 40 ? 'ready' : combined >= 28 ? 'risky' : 'blocked';

  return {
    verdict,
    headline:
      verdict === 'ready'
        ? '方案已经具备上会条件，但还需要把核心卖点讲得更锐利。'
        : verdict === 'risky'
          ? '方向基本对，但关键指标和话术还不够稳。'
          : '当前方案风险过高，先别拿去见客户。',
    positives: [
      `QPS 预估 ${estimate.estimatedQPS.toFixed(0)}，已经形成清晰容量假设。`,
      technicalFit >= 24
        ? '客户的关键性能和约束条件已经被正面覆盖。'
        : '硬件与框架选择已明确，方案不再停留在空泛描述。',
    ],
    risks: [
      technicalFit >= 24
        ? '下一轮更可能被追问峰值流量、冗余和交付细节。'
        : `技术匹配分 ${technicalFit}/25，说明关键约束仍有未覆盖项。`,
      costReasoning >= 24
        ? '客户仍会追问单位成本、ROI 和扩容后的账单走势。'
        : `成本推演分 ${costReasoning}/25，客户可能继续追问预算合理性。`,
    ],
    nextSteps: [
      '补一句为什么这套配置最适合当前客户场景。',
      '准备好预算、时延、吞吐三个数字的口头答法。',
      '把交付路径讲成三步，不要只讲产品名词。',
    ],
    revisedPitch:
      `我们建议采用 ${proposal.hardwareId} x${proposal.hardwareQuantity} 搭配 ${proposal.frameworkId}，` +
      `在满足吞吐与响应目标的前提下，把预算和扩容路径一起讲清楚。`,
  };
}

function fallbackFeedback(
  technicalFit: number,
  costReasoning: number,
  researchDepth: number,
): string {
  return `你的方案基础是成立的，但客户能否买单仍取决于你是否把技术、成本和业务约束讲成一条线。当前技术匹配 ${technicalFit}/25、成本推演 ${costReasoning}/25、研究深度 ${researchDepth}/25，下一轮重点是把证据说得更具体。`;
}

function buildStrengths(technicalFit: number, costReasoning: number): string[] {
  const strengths = [
    technicalFit >= 18 ? '方案和客户核心指标基本对齐。' : '至少给出了明确的技术方向。',
    costReasoning >= 18 ? '成本逻辑能支撑商务讨论。' : '已经开始把预算纳入设计。',
    '回答没有完全停留在产品口号层面。',
  ];

  return strengths.slice(0, 3);
}

function buildRisks(
  technicalFit: number,
  costReasoning: number,
  researchDepth: number,
): string[] {
  return [
    technicalFit < 18 ? '技术选型和客户约束仍有偏差。' : '仍需准备更细的性能论据。',
    costReasoning < 18 ? '预算说明还不够扎实。' : '还可以继续压缩成本解释的模糊地带。',
    researchDepth < 14 ? '前期调研显得偏浅，容易被客户追问。' : '研究材料还可以再转成更明确的客户语言。',
  ];
}

function clampScore(value: number): number {
  return Math.max(0, Math.min(25, Math.round(value)));
}
