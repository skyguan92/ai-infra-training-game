---
title: "NVIDIA A100 80GB"
category: "hardware"
vendor: "NVIDIA"
---

## Overview

The NVIDIA A100 80GB (based on the Ampere architecture, GA100 die) is the workhorse GPU that defined the modern AI datacenter era. Released in 2020, it remains one of the most widely deployed accelerators for both training and inference workloads globally. Its mature software ecosystem (CUDA, cuDNN, TensorRT) and broad framework support make it a low-risk choice for production inference deployments.

The A100 is available in both PCIe and SXM form factors. The SXM variant delivers higher memory bandwidth (2,039 GB/s vs. 2,039 GB/s for 80GB SXM) and supports NVLink for multi-GPU communication at up to 600 GB/s bidirectional bandwidth. For inference, the PCIe variant is often sufficient and more cost-effective.

## Key Specifications

| Spec | Value |
|------|-------|
| Architecture | NVIDIA Ampere (GA100) |
| GPU Memory | 80 GB HBM2e |
| Memory Bandwidth | 2,039 GB/s (SXM) / 2,039 GB/s (PCIe 80GB) |
| FP16 Tensor Core | 312 TFLOPS |
| INT8 Tensor Core | 624 TOPS |
| FP8 | Not supported |
| TDP | 300W (PCIe) / 400W (SXM) |
| Multi-Instance GPU | Up to 7 MIG instances |
| NVLink | 3rd gen, 600 GB/s (SXM) |
| PCIe | Gen4 x16 |
| Form Factors | PCIe, SXM |

## Performance

For large language model inference (e.g., LLaMA-2 70B with TensorRT-LLM, FP16/INT8 mixed precision):

- **Throughput**: ~40 QPS (queries per second) per GPU for typical chat-style workloads (512 input / 128 output tokens)
- **Time to First Token (TTFT)**: ~80ms at moderate load
- **Inter-Token Latency (ITL)**: ~25-35ms per token
- **Max Context**: Comfortable with 4K-8K context; 16K+ requires careful memory management or MIG partitioning trade-offs
- **Batch Size Sweet Spot**: 8-16 concurrent requests for optimal throughput/latency balance

The A100 struggles with very large models (70B+) on a single GPU due to the 80GB memory limit. Tensor parallelism across 2-4 GPUs is typically required, which introduces NVLink dependency and reduces per-GPU efficiency by 15-25%.

## Pricing

| Deployment | Approximate Monthly Cost |
|------------|-------------------------|
| Cloud (AWS p4d.24xlarge, 8x A100) | ~$25,000-32,000/mo on-demand; ~$15,000-19,000 reserved |
| Cloud (per GPU equivalent) | ~$3,000-4,000/mo |
| Colocation (owned hardware) | ~$1,500-2,500/mo per GPU (amortized over 3 years + power + cooling) |
| Managed service | ~$30,000/mo per 8-GPU node (typical) |

Total per-GPU effective cost when including all overhead: **~$30K/mo per inference node (8 GPUs)** in a managed deployment.

## When to Recommend

- **Good fit**: Budget-conscious deployments, smaller models (7B-13B) that fit in single GPU memory, customers who need MIG for multi-tenant isolation, customers with existing NVIDIA infrastructure and CUDA expertise
- **Not ideal**: Customers who need maximum throughput per dollar (B200 is better), very large model serving (70B+ single-GPU), latency-critical applications requiring sub-50ms TTFT
- **Migration path**: Many customers start with A100 and migrate to B200 as workloads scale; the software stack is largely compatible
- **Supply**: Widely available; no major supply constraints as of 2024-2025
