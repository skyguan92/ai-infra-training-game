import { describe, it, expect } from 'vitest';
import { ScoringService, HARDWARE_CATALOG, FRAMEWORK_CATALOG } from '@server/services/scoring-service';
import type { ProposalConfig, ClientRequirements } from '@shared/types';

describe('ScoringService', () => {
  const service = new ScoringService();

  // ── helpers ──────────────────────────────────────────────────────────────

  const makeProposal = (overrides: Partial<ProposalConfig> = {}): ProposalConfig => ({
    hardwareId: 'nvidia_h100_80gb',
    hardwareQuantity: 4,
    frameworkId: 'vllm',
    deploymentMode: 'distributed',
    highlights: 'High-performance inference cluster',
    ...overrides,
  });

  const makeRequirements = (overrides: Partial<ClientRequirements> = {}): ClientRequirements => ({
    qpsTarget: 200,
    maxTTFT: 100,
    monthlyBudget: 200000,
    requiresDomestic: false,
    preferredFrameworks: ['vllm'],
    specialNotes: '',
    ...overrides,
  });

  // ── 1. getEstimate: correct calculations ─────────────────────────────────

  describe('getEstimate', () => {
    it('returns correct calculations for a standard proposal', () => {
      // nvidia_h100_80gb: qpsPerUnit=80, monthlyCost=45000, ttft=50
      // vllm: performanceMultiplier=1.0
      // quantity=4
      const proposal = makeProposal();
      const estimate = service.getEstimate(proposal);

      const expectedQPS = 80 * 4 * 1.0; // 320
      const expectedMonthlyCost = 45000 * 4; // 180000
      const expectedTTFT = 50;
      const expectedCostPer1K = (expectedMonthlyCost / (expectedQPS * 3600 * 24 * 30)) * 1000;
      const expectedAnnualTCO = expectedMonthlyCost * 12;

      expect(estimate.estimatedQPS).toBe(expectedQPS);
      expect(estimate.monthlyCost).toBe(expectedMonthlyCost);
      expect(estimate.estimatedTTFT).toBe(expectedTTFT);
      expect(estimate.annualTCO).toBe(expectedAnnualTCO);
      expect(estimate.costPer1K).toBeCloseTo(expectedCostPer1K, 6);
    });

    it('applies framework performance multiplier to QPS', () => {
      // tensorrt_llm: performanceMultiplier=1.25
      const proposal = makeProposal({ frameworkId: 'tensorrt_llm', hardwareQuantity: 2 });
      const estimate = service.getEstimate(proposal);
      // nvidia_h100_80gb: qpsPerUnit=80
      expect(estimate.estimatedQPS).toBe(80 * 2 * 1.25); // 200
    });

    it('does not apply framework multiplier to TTFT', () => {
      // TTFT is hardware-only
      const proposal = makeProposal({ frameworkId: 'tensorrt_llm' });
      const estimate = service.getEstimate(proposal);
      expect(estimate.estimatedTTFT).toBe(HARDWARE_CATALOG['nvidia_h100_80gb'].ttft);
    });

    it('throws for unknown hardware', () => {
      const proposal = makeProposal({ hardwareId: 'invalid_gpu_9000' });
      expect(() => service.getEstimate(proposal)).toThrow();
    });

    it('throws for unknown framework', () => {
      const proposal = makeProposal({ frameworkId: 'nonexistent_framework' });
      expect(() => service.getEstimate(proposal)).toThrow();
    });
  });

  // ── 2. scoreTechnicalFit: good proposal ──────────────────────────────────

  describe('scoreTechnicalFit', () => {
    it('gives near-maximum score for a proposal meeting all requirements', () => {
      // H100 x4 via vllm: 320 QPS, 50ms TTFT — well above requirements
      const proposal = makeProposal();
      const requirements = makeRequirements({ qpsTarget: 200, maxTTFT: 100 });
      const score = service.scoreTechnicalFit(proposal, requirements);

      // Should be at or near 25 (preferred framework, meets QPS, meets TTFT, compatible)
      expect(score).toBe(25);
    });

    it('deducts heavily for domestic violation', () => {
      // NVIDIA hardware is not domestic
      const proposal = makeProposal({ hardwareId: 'nvidia_h100_80gb' });
      const requirements = makeRequirements({ requiresDomestic: true });
      const score = service.scoreTechnicalFit(proposal, requirements);

      // -15 penalty leaves at most 10 from 25
      expect(score).toBeLessThanOrEqual(10);
    });

    it('domestic hardware passes compliance requirement', () => {
      // huawei_ascend_910c is domestic, uses mindspore
      const proposal: ProposalConfig = {
        hardwareId: 'huawei_ascend_910c',
        hardwareQuantity: 8,
        frameworkId: 'mindspore',
        deploymentMode: 'distributed',
        highlights: 'Domestic compliant',
      };
      const requirements = makeRequirements({
        requiresDomestic: true,
        qpsTarget: 200,       // 55*8*0.8=352 > 200
        maxTTFT: 200,         // 100ms < 200ms
        preferredFrameworks: ['mindspore'],
      });
      const score = service.scoreTechnicalFit(proposal, requirements);
      // No penalty for domestic, QPS met, TTFT met, preferred framework
      expect(score).toBe(25);
    });

    it('deducts proportionally for QPS shortfall', () => {
      // cambricon_590: qpsPerUnit=20, vllm not supported -> use mindspore (0.8)
      // but mindspore doesn't support cambricon either, so use a scenario where QPS is low
      // Use huawei_ascend_910c (55 QPS) x1, mindspore (0.8): 55*1*0.8=44 QPS
      const proposal: ProposalConfig = {
        hardwareId: 'huawei_ascend_910c',
        hardwareQuantity: 1,
        frameworkId: 'mindspore',
        deploymentMode: 'single',
        highlights: '',
      };
      const requirements = makeRequirements({
        qpsTarget: 400,   // actual=44, big shortfall
        maxTTFT: 500,
        requiresDomestic: false,
        preferredFrameworks: [],
      });
      const baseScore = service.scoreTechnicalFit(proposal, requirements);
      // Should have significant deduction for QPS shortfall
      expect(baseScore).toBeLessThan(20);
    });

    it('deducts proportionally for TTFT exceeding maxTTFT', () => {
      // cambricon_590: ttft=180, require maxTTFT=80
      const proposal: ProposalConfig = {
        hardwareId: 'cambricon_590',
        hardwareQuantity: 10,
        frameworkId: 'mindspore',
        deploymentMode: 'distributed',
        highlights: '',
      };
      // mindspore only supports huawei_ascend_910c, not cambricon
      // So framework incompatibility -10 applies; but we still check TTFT deduction
      const requirements = makeRequirements({
        qpsTarget: 100,
        maxTTFT: 80,     // cambricon ttft=180 > 80
        requiresDomestic: false,
        preferredFrameworks: [],
      });
      const score = service.scoreTechnicalFit(proposal, requirements);
      expect(score).toBeLessThan(15);
    });

    it('deducts for non-preferred framework when preferredFrameworks is non-empty', () => {
      const proposal = makeProposal({ frameworkId: 'sglang' }); // not vllm
      const requirements = makeRequirements({ preferredFrameworks: ['vllm'] });
      const scoreNonPreferred = service.scoreTechnicalFit(proposal, requirements);

      const proposalPreferred = makeProposal({ frameworkId: 'vllm' });
      const scorePreferred = service.scoreTechnicalFit(proposalPreferred, requirements);

      expect(scoreNonPreferred).toBeLessThan(scorePreferred);
    });

    it('no deduction for framework preference when preferredFrameworks is empty', () => {
      const proposal = makeProposal({ frameworkId: 'sglang' });
      const requirements = makeRequirements({ preferredFrameworks: [] });
      const score = service.scoreTechnicalFit(proposal, requirements);
      // No -3 for preferred frameworks (list is empty), should be higher
      expect(score).toBeGreaterThanOrEqual(22);
    });

    it('deducts for framework not supporting hardware', () => {
      // mindspore only supports huawei_ascend_910c; using it with nvidia_h100_80gb is incompatible
      const proposal = makeProposal({
        hardwareId: 'nvidia_h100_80gb',
        frameworkId: 'mindspore',
      });
      const requirements = makeRequirements({ preferredFrameworks: [] });
      const score = service.scoreTechnicalFit(proposal, requirements);
      // Should deduct -10 for incompatibility
      expect(score).toBeLessThanOrEqual(15);
    });

    it('floors at 0 even with multiple severe penalties', () => {
      // Domestic violation + large QPS shortfall + incompatible framework
      const proposal: ProposalConfig = {
        hardwareId: 'nvidia_h100_80gb',   // not domestic
        hardwareQuantity: 1,
        frameworkId: 'mindspore',          // incompatible with nvidia
        deploymentMode: 'single',
        highlights: '',
      };
      const requirements = makeRequirements({
        requiresDomestic: true,  // -15
        qpsTarget: 10000,        // huge shortfall -10
        maxTTFT: 10,             // 50ms > 10ms -8
        preferredFrameworks: ['vllm'], // -3
      });
      const score = service.scoreTechnicalFit(proposal, requirements);
      expect(score).toBe(0);
    });
  });

  // ── 3. scoreCostReasoning ────────────────────────────────────────────────

  describe('scoreCostReasoning', () => {
    it('gives high score when within budget', () => {
      // H100 x4 = 180000/month, budget = 200000
      const proposal = makeProposal();
      const requirements = makeRequirements({ monthlyBudget: 200000 });
      const score = service.scoreCostReasoning(proposal, requirements);
      expect(score).toBeGreaterThanOrEqual(20);
    });

    it('deducts for over-budget proposal', () => {
      // H100 x8 = 360000/month, budget = 200000 -> overrun
      const proposal = makeProposal({ hardwareQuantity: 8 });
      const requirements = makeRequirements({ monthlyBudget: 200000 });
      const score = service.scoreCostReasoning(proposal, requirements);
      expect(score).toBeLessThan(20);
    });

    it('gives maximum 25 for well-within-budget proposals', () => {
      // H100 x1 = 45000/month within 200000 budget, 45000 >= 0.5*200000=100000? No, 45000 < 100000 -> -3 penalty for being too cheap
      // H100 x3 = 135000/month, budget=200000 -> within range (135000 > 100000=0.5*200000), no underprovisioned penalty
      const proposal = makeProposal({ hardwareQuantity: 3 });
      const requirements = makeRequirements({ monthlyBudget: 200000 });
      const score = service.scoreCostReasoning(proposal, requirements);
      // Within budget and not suspiciously cheap
      expect(score).toBeGreaterThanOrEqual(22);
    });

    it('deducts small penalty for suspiciously cheap proposal', () => {
      // H100 x1 = 45000/month, budget = 200000 -> 45000 < 0.5*200000=100000 -> -3
      const cheap = makeProposal({ hardwareQuantity: 1 });
      const normal = makeProposal({ hardwareQuantity: 3 }); // 135000 > 100000
      const requirementsFixed = makeRequirements({ monthlyBudget: 200000 });

      const cheapScore = service.scoreCostReasoning(cheap, requirementsFixed);
      const normalScore = service.scoreCostReasoning(normal, requirementsFixed);

      expect(cheapScore).toBeLessThan(normalScore);
    });

    it('scores low for extreme over-budget', () => {
      // B200 x100 = 6500000/month, budget=200000 -> massive overrun -> max -15 deduction
      const proposal = makeProposal({ hardwareId: 'nvidia_b200', hardwareQuantity: 100 });
      const requirements = makeRequirements({ monthlyBudget: 200000 });
      const score = service.scoreCostReasoning(proposal, requirements);
      // Over-budget deduction maxes at -15; score should be well below 15
      expect(score).toBeLessThan(15);
    });
  });

  // ── 4. calculateRating ───────────────────────────────────────────────────

  describe('calculateRating', () => {
    it('returns S for score >= 90', () => {
      expect(service.calculateRating(90)).toBe('S');
      expect(service.calculateRating(100)).toBe('S');
      expect(service.calculateRating(95)).toBe('S');
    });

    it('returns A for score 75-89', () => {
      expect(service.calculateRating(75)).toBe('A');
      expect(service.calculateRating(89)).toBe('A');
      expect(service.calculateRating(80)).toBe('A');
    });

    it('returns B for score 60-74', () => {
      expect(service.calculateRating(60)).toBe('B');
      expect(service.calculateRating(74)).toBe('B');
      expect(service.calculateRating(65)).toBe('B');
    });

    it('returns C for score < 60', () => {
      expect(service.calculateRating(59)).toBe('C');
      expect(service.calculateRating(0)).toBe('C');
      expect(service.calculateRating(30)).toBe('C');
    });
  });

  // ── 5. HARDWARE_CATALOG & FRAMEWORK_CATALOG exports ──────────────────────

  describe('catalogs', () => {
    it('HARDWARE_CATALOG contains all expected hardware IDs', () => {
      const expectedIds = [
        'nvidia_a100_80gb',
        'nvidia_h100_80gb',
        'nvidia_b200',
        'amd_mi300x',
        'huawei_ascend_910c',
        'cambricon_590',
      ];
      for (const id of expectedIds) {
        expect(HARDWARE_CATALOG).toHaveProperty(id);
        expect(HARDWARE_CATALOG[id].id).toBe(id);
      }
    });

    it('FRAMEWORK_CATALOG contains all expected framework IDs', () => {
      const expectedIds = ['vllm', 'tensorrt_llm', 'sglang', 'mindspore'];
      for (const id of expectedIds) {
        expect(FRAMEWORK_CATALOG).toHaveProperty(id);
        expect(FRAMEWORK_CATALOG[id].id).toBe(id);
      }
    });

    it('domestic hardware is correctly flagged', () => {
      expect(HARDWARE_CATALOG['huawei_ascend_910c'].domestic).toBe(true);
      expect(HARDWARE_CATALOG['cambricon_590'].domestic).toBe(true);
      expect(HARDWARE_CATALOG['nvidia_h100_80gb'].domestic).toBe(false);
      expect(HARDWARE_CATALOG['nvidia_b200'].domestic).toBe(false);
    });
  });
});
