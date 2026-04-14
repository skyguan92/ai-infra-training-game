---
title: "Huawei Ascend 910C"
category: "hardware"
vendor: "Huawei"
---

## Overview

The Huawei Ascend 910C is a domestically-produced AI accelerator designed for the Chinese market, where US export restrictions on advanced NVIDIA and AMD GPUs have created significant demand for local alternatives. The 910C is the latest iteration of Huawei's Ascend AI processor family, built on the Da Vinci architecture. It is manufactured using a mature process node and represents the most capable domestic AI chip currently available for large-scale inference deployments in China.

The Ascend 910C uses the CANN (Compute Architecture for Neural Networks) software stack and supports the MindSpore framework natively. It also provides compatibility layers for PyTorch (through MindSpore Lite or Ascend PyTorch Adapter), though the developer experience and optimization maturity lag behind CUDA significantly.

## Key Specifications

| Spec | Value |
|------|-------|
| Architecture | Huawei Da Vinci 2.0 |
| AI Compute (FP16) | ~320 TFLOPS (estimated) |
| INT8 | ~640 TOPS (estimated) |
| GPU Memory | 64 GB HBM2e |
| Memory Bandwidth | ~1,600 GB/s |
| TDP | 350W |
| Interconnect | HCCS (Huawei Cache Coherent System), ~400 GB/s |
| Process Node | 7nm (SMIC) |

Note: Huawei does not publicly disclose all specifications. Values above are based on industry estimates and benchmark data.

## Performance

For large language model inference (e.g., ChatGLM-3 6B or Qwen 14B with MindSpore, FP16/INT8):

- **Throughput**: ~55 QPS per chip for chat workloads (512 input / 128 output tokens) on 14B-class models
- **Time to First Token (TTFT)**: ~100ms at moderate load
- **Inter-Token Latency (ITL)**: ~35-50ms per token
- **Max Context**: 4K-8K comfortably; 16K+ requires multi-chip parallelism
- **Batch Size Sweet Spot**: 4-8 concurrent requests
- **vs. A100**: Approximately 0.5-0.7x throughput for equivalent workloads
- **vs. H100**: Approximately 0.3-0.4x throughput

Performance varies significantly based on model architecture and optimization. Models specifically optimized for the Ascend platform (like Huawei's own PanGu models) perform considerably better than generic ports.

## Pricing

| Deployment | Approximate Monthly Cost |
|------------|-------------------------|
| Huawei Cloud (per chip equivalent) | ~$2,500-3,500/mo |
| 8-chip Atlas 900 cluster node | ~$22,000/mo |
| On-premises purchase | ~$8,000-12,000 per chip (list price) |

The Ascend 910C is competitively priced, especially considering that it is the only viable option for many Chinese enterprises that cannot procure NVIDIA A100/H100/H200 GPUs due to export restrictions.

## When to Recommend

- **Good fit**: Chinese domestic customers subject to GPU export restrictions, government and state-owned enterprise projects requiring domestic technology, workloads running Chinese-origin models (Qwen, ChatGLM, Baichuan, PanGu), customers seeking Huawei full-stack solutions (hardware + cloud + framework)
- **Not ideal**: International deployments, customers requiring peak performance, workloads requiring CUDA-specific optimizations, teams without MindSpore/CANN expertise
- **Key selling point**: Regulatory compliance for domestic AI infrastructure in China; the only high-performance domestic option at scale
- **Risk factors**: Software ecosystem maturity, limited international support, performance gap vs. latest NVIDIA hardware, 64GB memory limits large model deployment
- **Supply**: Available through Huawei Cloud and direct enterprise sales in China; supply has improved in 2024-2025 but still constrained for large orders
