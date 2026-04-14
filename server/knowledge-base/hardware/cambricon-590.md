---
title: "Cambricon MLU590"
category: "hardware"
vendor: "Cambricon"
---

## Overview

The Cambricon MLU590 is a domestic Chinese AI accelerator produced by Cambricon Technologies, a Beijing-based semiconductor company that pioneered neural processing unit (NPU) design in China. The MLU590 is positioned as a mid-range inference accelerator targeting cloud service providers and enterprise customers in the Chinese market. While less powerful than the Huawei Ascend 910C, it offers a lower price point and has found adoption in several Chinese cloud platforms.

Cambricon provides the Neuware SDK (including BANG C language, CNNL library, and MagicMind inference engine) for development. PyTorch integration is available through the Cambricon PyTorch (Catch) plugin, though the ecosystem is considerably smaller than both CUDA and CANN.

## Key Specifications

| Spec | Value |
|------|-------|
| Architecture | MLUv03 |
| AI Compute (FP16) | ~200 TFLOPS (estimated) |
| INT8 | ~400 TOPS (estimated) |
| GPU Memory | 48 GB HBM2e |
| Memory Bandwidth | ~1,024 GB/s |
| TDP | 300W |
| Interconnect | MLU-Link, ~200 GB/s |
| Process Node | 7nm |

## Performance

For large language model inference (e.g., ChatGLM-3 6B or Qwen 7B with MagicMind, INT8):

- **Throughput**: ~20 QPS per chip for chat workloads (512 input / 128 output tokens) on 7B-class models
- **Time to First Token (TTFT)**: ~180ms at moderate load
- **Inter-Token Latency (ITL)**: ~50-80ms per token
- **Max Context**: 2K-4K comfortably; longer contexts severely memory-constrained
- **Batch Size Sweet Spot**: 2-4 concurrent requests
- **vs. A100**: Approximately 0.3-0.4x throughput
- **vs. Ascend 910C**: Approximately 0.4-0.5x throughput

The 48GB memory significantly limits the MLU590 for large model inference. Models above 13B parameters require multi-chip tensor parallelism. The chip is most competitive for smaller models (3B-7B) deployed at moderate scale.

## Pricing

| Deployment | Approximate Monthly Cost |
|------------|-------------------------|
| Cloud (per chip equivalent) | ~$1,500-2,000/mo |
| 8-chip cluster node | ~$13,000/mo |
| On-premises purchase | ~$5,000-7,000 per chip |

The MLU590's value proposition is purely price-driven. At roughly 40-50% of the cost of an Ascend 910C, it can be economical for workloads where throughput-per-dollar matters more than absolute performance.

## When to Recommend

- **Good fit**: Budget-constrained domestic Chinese deployments, smaller model inference (3B-7B parameters), high-volume low-latency-tolerance workloads (batch processing, offline inference), customers building on Cambricon cloud partner platforms
- **Not ideal**: Large model serving (13B+), latency-sensitive real-time applications, international deployments, customers who need mature software ecosystem
- **Key selling point**: Lowest cost domestic AI accelerator with viable LLM inference capability
- **Risk factors**: Smallest software ecosystem of all options, 48GB memory severely limits model size, lower throughput requires more chips for equivalent capacity, company financial stability concerns relative to Huawei/NVIDIA
- **Supply**: Available through Cambricon's cloud partners and direct sales in China; generally no supply constraints
- **Comparison with Ascend 910C**: For same-budget deployments, 2-3 MLU590 chips may provide comparable aggregate throughput to one Ascend 910C for small model workloads, but with higher operational complexity
