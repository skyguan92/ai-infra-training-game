import type { ClientRequirements, MissionScript } from '../types.js';
import { getMissionById } from '../data/chapter1.js';

function formatRequirements(requirements: ClientRequirements): string {
  return [
    `- QPS target: ${requirements.qpsTarget}`,
    `- Max TTFT: ${requirements.maxTTFT}ms`,
    `- Monthly budget: ${requirements.monthlyBudget} RMB`,
    `- Domestic-only: ${requirements.requiresDomestic ? 'yes' : 'no'}`,
    `- Preferred frameworks: ${requirements.preferredFrameworks.join(', ') || 'none'}`,
    `- Special notes: ${requirements.specialNotes}`,
  ].join('\n');
}

export function getMissionScript(missionId: string | null | undefined): MissionScript | null {
  if (!missionId) {
    return null;
  }

  return getMissionById(missionId) ?? null;
}

export function getMissionScriptOrThrow(missionId: string): MissionScript {
  const mission = getMissionScript(missionId);
  if (!mission) {
    throw new Error(`Mission not found: ${missionId}`);
  }

  return mission;
}

export function buildMissionContext(missionId: string | null | undefined): string {
  const mission = getMissionScript(missionId);
  if (!mission) {
    return 'No active mission context.';
  }

  return buildMissionContextFromScript(mission);
}

export function buildMissionContextFromScript(mission: MissionScript): string {
  return [
    `Mission: ${mission.title} (${mission.id})`,
    `Client: ${mission.clientName}`,
    `Industry: ${mission.clientIndustry}`,
    `Description: ${mission.description}`,
    'Requirements:',
    formatRequirements(mission.requirements),
    'Challenge questions:',
    ...mission.challengeQuestions.map((question, index) => `${index + 1}. ${question}`),
  ].join('\n');
}
