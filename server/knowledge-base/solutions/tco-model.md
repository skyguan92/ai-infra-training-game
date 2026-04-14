---
title: "TCO Calculation Model"
category: "solutions"
vendor: "internal"
---

## Overview

Total Cost of Ownership (TCO) analysis is the cornerstone of AI inference pre-sales. Customers rarely buy GPU hardware in isolation -- they need to understand the full cost of running inference at their target scale over a 2-3 year horizon. A well-constructed TCO model differentiates our platform from competitors who quote only hardware costs and helps customers make informed decisions between cloud, on-premises, and hybrid deployment strategies.

This document provides the TCO calculation methodology, cost component breakdowns, and reference data for building customer-specific proposals.

## TCO Components

### 1. Hardware Cost (40-60% of TCO)

The largest component. Includes GPU accelerators, CPU servers, networking, and storage.

| Item | Typical Cost Range | Amortization |
|------|-------------------|-------------|
| NVIDIA A100 80GB (per GPU) | $15,000-20,000 purchase | 3 years |
| NVIDIA H100 80GB (per GPU) | $30,000-40,000 purchase | 3 years |
| NVIDIA B200 (per GPU) | $40,000-50,000 purchase | 3 years |
| AMD MI300X (per GPU) | $12,000-18,000 purchase | 3 years |
| Huawei Ascend 910C (per chip) | $8,000-12,000 purchase | 3 years |
| Host server (per 8-GPU node) | $15,000-30,000 | 3-5 years |
| InfiniBand HDR switch (per port) | $500-1,000 | 5 years |
| NVLink Switch (for GB200 NVL72) | Included in system price | 3 years |
| Storage (per TB NVMe) | $200-400 | 3 years |

**Monthly amortized hardware cost per GPU:**
- A100: ~$500-700/mo
- H100: ~$1,000-1,400/mo
- B200: ~$1,300-1,700/mo
- MI300X: ~$400-600/mo

### 2. Infrastructure & Facilities (15-25% of TCO)

Data center costs associated with operating GPU hardware.

| Item | Typical Cost |
|------|-------------|
| Power (per GPU) | $150-400/mo (depends on TDP and electricity rate) |
| Cooling (per GPU) | $50-150/mo (roughly 30-40% of power cost) |
| Rack space (per U) | $100-300/mo |
| Network bandwidth | $500-2,000/mo per rack |

**Power calculation:**
```
Monthly power cost = GPU TDP (W) * PUE * Hours * Electricity Rate
Example (A100): 400W * 1.3 PUE * 730 hrs * $0.10/kWh = $380/mo
Example (B200): 1000W * 1.3 PUE * 730 hrs * $0.10/kWh = $949/mo
```

### 3. Software & Licensing (5-10% of TCO)

| Item | Typical Cost |
|------|-------------|
| NVIDIA AI Enterprise license | $4,500/GPU/year (~$375/GPU/mo) |
| Our inference platform license | Custom pricing (see products/our-platform) |
| Kubernetes / orchestration | $0-500/mo (open-source to enterprise) |
| Monitoring & observability | $200-500/mo per cluster |

### 4. Operations & Personnel (10-20% of TCO)

| Item | Typical Cost |
|------|-------------|
| MLOps engineer (dedicated) | $15,000-25,000/mo fully loaded |
| Shared operations team (per cluster) | $5,000-10,000/mo |
| On-call / incident response | $2,000-5,000/mo |

### 5. Opportunity Cost & Risk

Not directly priced but important for customer conversations:
- **Downtime cost**: Revenue loss during GPU failures or maintenance
- **Scaling delay**: Time to procure and deploy additional capacity
- **Technology obsolescence**: Risk of hardware becoming uncompetitive before amortization completes

## TCO Comparison Framework

### Cloud vs. On-Premises Break-Even

```
Monthly cloud cost = QPS_needed / QPS_per_GPU * Cloud_GPU_price
Monthly on-prem cost = (Hardware_amortized + Power + Cooling + Software + Ops) * GPU_count

Break-even utilization = On_prem_monthly / Cloud_monthly
```

**Rule of thumb:**
- Below 40% average utilization: Cloud is cheaper
- 40-70% utilization: Depends on specific pricing; detailed analysis needed
- Above 70% utilization: On-premises is almost always cheaper (30-50% savings)

### Cost-Per-Token Calculation

```
Cost per 1M tokens = (Monthly GPU cost * 1,000,000) / (QPS * Tokens_per_query * Seconds_per_month)

Example (A100, vLLM, 70B model):
= ($3,500 * 1,000,000) / (40 * 640 * 2,592,000)
= $3,500,000 / 66,355,200,000
= $0.053 per 1M tokens
```

### Reference TCO Scenarios

| Scenario | Hardware | Scale | Monthly TCO | Cost/1M tokens |
|----------|----------|-------|-------------|----------------|
| Small startup | 4x A100 cloud | 80 QPS | $14,000 | $0.11 |
| Mid-enterprise | 16x A100 on-prem | 320 QPS | $28,000 | $0.05 |
| Large enterprise | 32x H100 on-prem | 1,600 QPS | $72,000 | $0.03 |
| Hyperscale | 8x B200 node | 1,600 QPS | $65,000 | $0.025 |

## When to Use This Model

- **RFP responses**: Always include TCO analysis to demonstrate value beyond hardware cost
- **Competitive displacement**: Show how our platform reduces operational cost (component 4) through automation
- **Cloud migration**: Use break-even analysis to justify on-premises investment
- **Upgrade justification**: Show how B200 migration pays for itself through cost-per-token improvement despite higher hardware cost
- **Budget planning**: Help customers forecast 2-3 year infrastructure spend with growth projections
