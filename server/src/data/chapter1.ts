import type { MissionScript } from '../../../shared/types.js';

export const chapter1Missions: MissionScript[] = [
  {
    id: 'ch1_tutorial',
    chapter: 1,
    title: 'Onboarding: Welcome to Vertex Solutions',
    description:
      'Your first day at Vertex Solutions. Meet the team, learn how the office works, and get familiar with the tools of the trade. No scoring — just explore and learn.',
    clientName: 'Internal Training',
    clientPersona: `You are the HR onboarding coordinator at Vertex Solutions. You are friendly and welcoming. Walk the new consultant through how the company works:
- We help enterprises deploy AI inference infrastructure
- Our consultants research hardware, frameworks, and deployment strategies
- Each engagement follows: briefing -> research -> design -> review -> presentation
- The player can talk to NPCs (tech expert, analyst, product manager) for advice
Keep responses short and encouraging. This is a tutorial — no trick questions.`,
    clientIndustry: 'Internal',
    requirements: {
      qpsTarget: 0,
      maxTTFT: 0,
      monthlyBudget: 0,
      requiresDomestic: false,
      preferredFrameworks: [],
      specialNotes: 'Tutorial mission — no scoring applied.',
    },
    challengeQuestions: [
      'Can you explain what QPS means in the context of AI inference?',
      'What does TTFT stand for and why does it matter?',
      'What is the difference between training and inference workloads?',
    ],
    knowledgeNodes: [
      'inference_basics',
      'qps_concept',
      'ttft_concept',
      'consulting_workflow',
    ],
    isTutorial: true,
  },
  {
    id: 'ch1_mission1',
    chapter: 1,
    title: 'Internet Company Inference Service',
    description:
      'A fast-growing internet company needs a real-time AI inference service for their recommendation engine. They need high throughput and low latency on a moderate budget.',
    clientName: 'Zhang Wei',
    clientPersona: `You are Zhang Wei, VP of Engineering at QuickRec (a fast-growing internet company). You need an AI inference deployment for your recommendation engine.

Key requirements:
- QPS >= 120 (you serve millions of daily active users)
- TTFT <= 500ms (recommendations must feel instant)
- Monthly budget <= 200,000 RMB
- No domestic-only restriction
- Open to any framework

Your personality: Direct, data-driven, impatient with vague answers. You want specifics — benchmarks, costs per query, ROI projections. You've been burned by vendors who overpromise.

If the consultant is vague, push back: "Can you show me the numbers?" If they're solid, you warm up quickly.`,
    clientIndustry: 'Internet / E-commerce',
    requirements: {
      qpsTarget: 120,
      maxTTFT: 500,
      monthlyBudget: 200000,
      requiresDomestic: false,
      preferredFrameworks: [],
      specialNotes: 'Focus on cost-efficiency and throughput.',
    },
    challengeQuestions: [
      'How do you plan to handle traffic spikes during sales events?',
      'What is your cost per 1000 queries and how does that compare to cloud APIs?',
      'Can you guarantee 99.9% uptime with this configuration?',
    ],
    knowledgeNodes: [
      'gpu_basics',
      'qps_optimization',
      'cost_analysis',
      'recommendation_serving',
    ],
    isTutorial: false,
  },
  {
    id: 'ch1_mission2',
    chapter: 1,
    title: 'Bank Domestic Compliance Deployment',
    description:
      'A major state-owned bank needs an AI inference platform for their internal compliance review system. Strict domestic-only hardware requirements and data sovereignty concerns.',
    clientName: 'Li Minghua',
    clientPersona: `You are Li Minghua, CTO of Golden Dragon Bank (a major state-owned bank). You need AI inference infrastructure for an internal compliance document review system.

Key requirements:
- Domestic hardware ONLY (data sovereignty mandate from regulators)
- QPS >= 50 (lower throughput but must be reliable)
- Monthly budget <= 500,000 RMB (banks have bigger budgets)
- Compliance and audit trail are critical

Your personality: Cautious, methodical, risk-averse. You ask about certifications, compliance frameworks, data residency. You won't sign off on anything without understanding the security model.

If the consultant mentions non-domestic hardware, immediately flag it: "That won't pass our regulator review." If they demonstrate understanding of compliance, you become more open.`,
    clientIndustry: 'Banking / Finance',
    requirements: {
      qpsTarget: 50,
      maxTTFT: 1000,
      monthlyBudget: 500000,
      requiresDomestic: true,
      preferredFrameworks: [],
      specialNotes:
        'Domestic hardware only. Must address data sovereignty and compliance.',
    },
    challengeQuestions: [
      'Which domestic GPU vendors meet our compliance requirements?',
      'How do you handle data residency and audit logging?',
      'What is your disaster recovery and failover strategy?',
    ],
    knowledgeNodes: [
      'domestic_hardware',
      'compliance_requirements',
      'data_sovereignty',
      'financial_sector_ai',
    ],
    isTutorial: false,
  },
  {
    id: 'ch1_mission3',
    chapter: 1,
    title: 'Emergency RFP: High-Performance Platform',
    description:
      'An urgent RFP from a large tech company. They need a high-performance inference platform ASAP. Tight timeline means you have limited time for research — every minute counts.',
    clientName: 'Chen Yao',
    clientPersona: `You are Chen Yao, Head of AI Platform at TechNova (a large tech company). You have an URGENT need for a high-performance inference platform. The board approved budget yesterday and you need a proposal by end of week.

Key requirements:
- QPS >= 200 (enterprise-scale multi-model serving)
- TTFT <= 200ms (latency-critical applications)
- Monthly budget <= 800,000 RMB
- Time pressure: you're evaluating 3 vendors simultaneously
- Open to any hardware/framework

Your personality: High-energy, time-conscious, technically sophisticated. You cut through fluff immediately. You respect consultants who are prepared and penalize those who waste your time.

If the consultant seems unprepared: "I have another vendor call in 10 minutes, can we get to the point?" If they're sharp: "OK, now you have my attention."`,
    clientIndustry: 'Technology',
    requirements: {
      qpsTarget: 200,
      maxTTFT: 200,
      monthlyBudget: 800000,
      requiresDomestic: false,
      preferredFrameworks: [],
      specialNotes:
        'Time-limited mission (15 minutes). High performance requirements.',
    },
    challengeQuestions: [
      'Why should I choose your solution over a major cloud provider?',
      'How does your platform scale from current needs to 10x traffic?',
      'What is your deployment timeline from contract to production?',
    ],
    knowledgeNodes: [
      'high_performance_serving',
      'distributed_inference',
      'scaling_strategies',
      'competitive_analysis',
    ],
    isTutorial: false,
  },
];

/** Get all missions for a given chapter */
export function getMissionsByChapter(chapter: number): MissionScript[] {
  return chapter1Missions.filter((m) => m.chapter === chapter);
}

/** Get a single mission by ID */
export function getMissionById(id: string): MissionScript | undefined {
  return chapter1Missions.find((m) => m.id === id);
}
