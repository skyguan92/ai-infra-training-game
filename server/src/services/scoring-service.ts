import type {
  ProposalConfig,
  ClientRequirements,
  ProposalEstimate,
  Rating,
  HardwareSpec,
  FrameworkSpec,
} from '../types.js';

// ── Catalogs ─────────────────────────────────────────────────────────────────

export const HARDWARE_CATALOG: Record<string, HardwareSpec> = {
  nvidia_a100_80gb: {
    id: 'nvidia_a100_80gb',
    name: 'NVIDIA A100 80GB',
    vendor: 'NVIDIA',
    vram: 80,
    qpsPerUnit: 40,
    monthlyCost: 30000,
    ttft: 80,
    domestic: false,
  },
  nvidia_h100_80gb: {
    id: 'nvidia_h100_80gb',
    name: 'NVIDIA H100 80GB',
    vendor: 'NVIDIA',
    vram: 80,
    qpsPerUnit: 80,
    monthlyCost: 45000,
    ttft: 50,
    domestic: false,
  },
  nvidia_b200: {
    id: 'nvidia_b200',
    name: 'NVIDIA B200',
    vendor: 'NVIDIA',
    vram: 192,
    qpsPerUnit: 200,
    monthlyCost: 65000,
    ttft: 25,
    domestic: false,
  },
  amd_mi300x: {
    id: 'amd_mi300x',
    name: 'AMD MI300X',
    vendor: 'AMD',
    vram: 192,
    qpsPerUnit: 70,
    monthlyCost: 38000,
    ttft: 60,
    domestic: false,
  },
  huawei_ascend_910c: {
    id: 'huawei_ascend_910c',
    name: 'Huawei Ascend 910C',
    vendor: 'Huawei',
    vram: 64,
    qpsPerUnit: 55,
    monthlyCost: 22000,
    ttft: 100,
    domestic: true,
  },
  cambricon_590: {
    id: 'cambricon_590',
    name: 'Cambricon MLU590',
    vendor: 'Cambricon',
    vram: 48,
    qpsPerUnit: 20,
    monthlyCost: 13000,
    ttft: 180,
    domestic: true,
  },
};

export const FRAMEWORK_CATALOG: Record<string, FrameworkSpec> = {
  vllm: {
    id: 'vllm',
    name: 'vLLM',
    performanceMultiplier: 1.0,
    supportedHardware: [
      'nvidia_a100_80gb',
      'nvidia_h100_80gb',
      'nvidia_b200',
      'amd_mi300x',
    ],
  },
  tensorrt_llm: {
    id: 'tensorrt_llm',
    name: 'TensorRT-LLM',
    performanceMultiplier: 1.25,
    supportedHardware: ['nvidia_a100_80gb', 'nvidia_h100_80gb', 'nvidia_b200'],
  },
  sglang: {
    id: 'sglang',
    name: 'SGLang',
    performanceMultiplier: 1.1,
    supportedHardware: [
      'nvidia_a100_80gb',
      'nvidia_h100_80gb',
      'nvidia_b200',
      'amd_mi300x',
    ],
  },
  mindspore: {
    id: 'mindspore',
    name: 'MindSpore',
    performanceMultiplier: 0.8,
    supportedHardware: ['huawei_ascend_910c'],
  },
};

// ── ScoringService ────────────────────────────────────────────────────────────

export class ScoringService {
  /**
   * Estimate proposal performance and cost.
   * Throws if hardware or framework is not found in catalogs.
   */
  getEstimate(proposal: ProposalConfig): ProposalEstimate {
    const hardware = HARDWARE_CATALOG[proposal.hardwareId];
    if (!hardware) {
      throw new Error(`Unknown hardware: ${proposal.hardwareId}`);
    }

    const framework = FRAMEWORK_CATALOG[proposal.frameworkId];
    if (!framework) {
      throw new Error(`Unknown framework: ${proposal.frameworkId}`);
    }

    const { hardwareQuantity: quantity } = proposal;
    const estimatedQPS = hardware.qpsPerUnit * quantity * framework.performanceMultiplier;
    const estimatedTTFT = hardware.ttft; // framework doesn't affect TTFT significantly
    const monthlyCost = hardware.monthlyCost * quantity;
    // cost per 1000 requests: ($/month) / (requests/month) * 1000
    const requestsPerMonth = estimatedQPS * 3600 * 24 * 30;
    const costPer1K = (monthlyCost / requestsPerMonth) * 1000;
    const annualTCO = monthlyCost * 12;

    return { monthlyCost, estimatedQPS, estimatedTTFT, costPer1K, annualTCO };
  }

  /**
   * Score technical fit: 0-25 points.
   *
   * Deductions from 25:
   *  - Domestic violation (requiresDomestic && !hardware.domestic): -15
   *  - QPS shortfall (estimatedQPS < qpsTarget): proportional up to -10
   *  - TTFT excess (estimatedTTFT > maxTTFT): proportional up to -8
   *  - Framework not preferred (preferredFrameworks non-empty & not included): -3
   *  - Framework incompatible with hardware: -10
   */
  scoreTechnicalFit(
    proposal: ProposalConfig,
    requirements: ClientRequirements,
  ): number {
    const hardware = HARDWARE_CATALOG[proposal.hardwareId];
    if (!hardware) {
      throw new Error(`Unknown hardware: ${proposal.hardwareId}`);
    }

    const framework = FRAMEWORK_CATALOG[proposal.frameworkId];
    if (!framework) {
      throw new Error(`Unknown framework: ${proposal.frameworkId}`);
    }

    const estimate = this.getEstimate(proposal);
    let score = 25;

    // Domestic compliance violation — severe
    if (requirements.requiresDomestic && !hardware.domestic) {
      score -= 15;
    }

    // QPS shortfall — proportional up to -10
    if (estimate.estimatedQPS < requirements.qpsTarget) {
      const shortfallRatio =
        (requirements.qpsTarget - estimate.estimatedQPS) / requirements.qpsTarget;
      const deduction = Math.min(shortfallRatio * 10, 10);
      score -= deduction;
    }

    // TTFT excess — proportional up to -8
    if (estimate.estimatedTTFT > requirements.maxTTFT) {
      const excessRatio =
        (estimate.estimatedTTFT - requirements.maxTTFT) / requirements.maxTTFT;
      const deduction = Math.min(excessRatio * 8, 8);
      score -= deduction;
    }

    // Framework not in preferred list
    if (
      requirements.preferredFrameworks.length > 0 &&
      !requirements.preferredFrameworks.includes(proposal.frameworkId)
    ) {
      score -= 3;
    }

    // Framework incompatible with hardware
    if (!framework.supportedHardware.includes(proposal.hardwareId)) {
      score -= 10;
    }

    return Math.max(0, score);
  }

  /**
   * Score cost reasoning: 0-25 points.
   *
   * Deductions from 25:
   *  - Over budget: proportional up to -15
   *  - Suspiciously cheap (< 50% of budget): -3
   * Bonus:
   *  - Low costPer1K relative to QPS delivered: up to +3 (capped at 25)
   */
  scoreCostReasoning(
    proposal: ProposalConfig,
    requirements: ClientRequirements,
  ): number {
    const estimate = this.getEstimate(proposal);
    const { monthlyCost, costPer1K, estimatedQPS } = estimate;
    const { monthlyBudget } = requirements;

    let score = 25;

    // Over-budget deduction — proportional up to -15
    if (monthlyCost > monthlyBudget) {
      const overrunRatio = (monthlyCost - monthlyBudget) / monthlyBudget;
      const deduction = Math.min(overrunRatio * 15, 15);
      score -= deduction;
    }

    // Suspiciously cheap / underprovisioned
    if (monthlyCost < monthlyBudget * 0.5) {
      score -= 3;
    }

    // Efficiency bonus: reward low cost-per-1K relative to the QPS being delivered.
    // Baseline: 1 token/$  → high efficiency bonus; scaled by estimatedQPS / 1000.
    // We give bonus up to +3 when costPer1K is very small.
    const efficiencyScore = estimatedQPS / (costPer1K * 1000 + 1);
    const bonus = Math.min(efficiencyScore * 3, 3);
    score += bonus;

    return Math.max(0, Math.min(25, score));
  }

  /**
   * Convert total score to a rating.
   *  S >= 90 | A >= 75 | B >= 60 | C < 60
   */
  calculateRating(total: number): Rating {
    if (total >= 90) return 'S';
    if (total >= 75) return 'A';
    if (total >= 60) return 'B';
    return 'C';
  }
}
