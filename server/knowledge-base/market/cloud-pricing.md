---
title: "Cloud GPU Pricing Comparison"
category: "market"
vendor: "various"
---

## Overview

Cloud GPU pricing is a critical reference for pre-sales engineers. Customers frequently compare our on-premises and managed solutions against public cloud alternatives. Understanding current cloud pricing allows us to construct compelling TCO comparisons and identify scenarios where our offerings provide superior economics. Prices fluctuate frequently; the data below reflects Q1 2025 pricing and should be updated quarterly.

Cloud GPU instances are typically priced per hour, with significant discounts available through reserved instances (1-3 year commitments) and spot/preemptible pricing (interruptible, no SLA).

## Major Cloud Providers — NVIDIA A100

| Provider | Instance Type | GPUs | On-Demand ($/hr) | Reserved 1yr ($/hr) | Spot ($/hr) |
|----------|--------------|------|-------------------|---------------------|-------------|
| AWS | p4d.24xlarge | 8x A100 40GB | $32.77 | $19.22 | $9.83-14.75 |
| AWS | p4de.24xlarge | 8x A100 80GB | $40.97 | $24.57 | $12.29-18.43 |
| Azure | ND96asr_A100_v4 | 8x A100 80GB | $27.20 | $16.08 | $8.16-10.88 |
| GCP | a2-ultragpu-8g | 8x A100 80GB | $29.39 | $18.49 | $8.82 |
| Oracle Cloud | BM.GPU.A100-v2.8 | 8x A100 80GB | $25.68 | $15.41 | N/A |
| Lambda Labs | gpu_8x_a100_80gb | 8x A100 80GB | $14.32 | N/A | N/A |

**Per-GPU equivalent (A100 80GB, on-demand):**
- AWS: ~$5.12/hr (~$3,700/mo)
- Azure: ~$3.40/hr (~$2,450/mo)
- GCP: ~$3.67/hr (~$2,640/mo)
- Lambda Labs: ~$1.79/hr (~$1,290/mo)

## Major Cloud Providers — NVIDIA H100

| Provider | Instance Type | GPUs | On-Demand ($/hr) | Reserved 1yr ($/hr) |
|----------|--------------|------|-------------------|---------------------|
| AWS | p5.48xlarge | 8x H100 80GB | $98.32 | $63.37 |
| Azure | ND96isr_H100_v5 | 8x H100 80GB | $97.09 | $57.89 |
| GCP | a3-highgpu-8g | 8x H100 80GB | $98.35 | $62.69 |
| CoreWeave | 8x H100 SXM | 8x H100 80GB | $23.92 | $17.94 |
| Lambda Labs | gpu_8x_h100_sxm | 8x H100 80GB | $23.92 | N/A |

**Per-GPU equivalent (H100 80GB, on-demand):**
- Hyperscalers (AWS/Azure/GCP): ~$12.00-12.30/hr (~$8,700/mo)
- GPU-focused (CoreWeave/Lambda): ~$2.99/hr (~$2,150/mo)

## Emerging — NVIDIA B200

As of early 2025, B200 cloud availability is extremely limited:

| Provider | Status | Estimated Pricing |
|----------|--------|-------------------|
| AWS | Preview (P6 instances) | ~$150-170/hr per 8-GPU node (estimated) |
| Azure | Preview (ND GB200 v6) | ~$140-160/hr per 8-GPU node (estimated) |
| CoreWeave | Early access | ~$6-8/hr per GPU |
| Oracle Cloud | Announced | TBD |

## Chinese Cloud — Domestic GPUs

| Provider | GPU | Per-GPU Price ($/hr equivalent) | Monthly |
|----------|-----|-------------------------------|---------|
| Huawei Cloud | Ascend 910C | ~$3.50-4.50 | ~$2,500-3,200 |
| Alibaba Cloud | Ascend 910C (Lingjun) | ~$3.00-4.00 | ~$2,200-2,900 |
| Baidu Cloud | Kunlun R200 | ~$2.00-3.00 | ~$1,400-2,200 |
| Cambricon Cloud Partner | MLU590 | ~$1.50-2.50 | ~$1,100-1,800 |

## AMD MI300X Cloud

| Provider | Instance Type | Per-GPU Price ($/hr) | Monthly |
|----------|--------------|---------------------|---------|
| Azure | ND MI300X v5 | ~$3.50 | ~$2,520 |
| Oracle Cloud | BM.GPU.MI300X.8 | ~$3.00 | ~$2,160 |

## Key Pricing Insights for Pre-Sales

1. **Hyperscaler premium**: AWS, Azure, and GCP charge 2-4x more than GPU-focused providers (CoreWeave, Lambda) for equivalent hardware. The premium pays for enterprise features (IAM, VPC, compliance certifications).

2. **Reserved vs. on-demand**: 1-year commitments typically save 35-40%. 3-year commitments save 50-60%. On-premises ownership at high utilization beats even reserved pricing.

3. **The GPU cloud arbitrage**: For customers spending >$50K/mo on cloud GPUs, migration to on-premises or managed service typically saves 30-50% within 12 months.

4. **Spot pricing risk**: Spot instances can be 60-70% cheaper but are unsuitable for production inference (preemption causes request failures). Only appropriate for batch/offline workloads.

5. **Chinese market dynamics**: Domestic GPU cloud pricing is lower in absolute terms but delivers less performance per dollar. The value proposition is regulatory compliance, not cost efficiency.

6. **Hidden costs**: Cloud pricing excludes data transfer (egress fees of $0.05-0.12/GB), storage, load balancers, and support tiers. These can add 10-20% to the headline GPU cost.
