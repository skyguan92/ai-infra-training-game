---
title: "NVIDIA B200"
category: "hardware"
vendor: "NVIDIA"
---

## Overview

The NVIDIA B200 is the flagship GPU of the Blackwell architecture generation, succeeding the Hopper-based H100/H200. Announced in 2024 and shipping in volume through 2025, the B200 represents a generational leap in inference performance. It features a dual-die design with 192 GB of HBM3e memory and second-generation Transformer Engine with native FP4 support, making it the most powerful single-GPU inference accelerator available.

The B200 is primarily available in SXM form factor and is designed for deployment in the NVIDIA GB200 NVL72 rack-scale system (72 GPUs with NVLink Switch), though individual DGX B200 (8-GPU) configurations are also available. The massive memory capacity allows serving 70B+ parameter models on a single GPU with room for large KV caches.

## Key Specifications

| Spec | Value |
|------|-------|
| Architecture | NVIDIA Blackwell (GB202, dual-die) |
| GPU Memory | 192 GB HBM3e |
| Memory Bandwidth | 8,000 GB/s |
| FP16 Tensor Core | 2,250 TFLOPS |
| FP8 Tensor Core | 4,500 TFLOPS |
| FP4 Tensor Core | 9,000 TFLOPS |
| INT8 Tensor Core | 4,500 TOPS |
| TDP | 1,000W (SXM) |
| NVLink | 5th gen, 1,800 GB/s |
| Form Factors | SXM (DGX, HGX, GB200 NVL72) |

## Performance

For large language model inference (e.g., LLaMA-2 70B or LLaMA-3 405B with TensorRT-LLM, FP8/FP4):

- **Throughput**: ~200 QPS per GPU for chat workloads (512 input / 128 output tokens) on 70B-class models
- **Time to First Token (TTFT)**: ~25ms at moderate load
- **Inter-Token Latency (ITL)**: ~8-12ms per token
- **Max Context**: Comfortable with 32K-128K context lengths on 70B models
- **Batch Size Sweet Spot**: 32-64 concurrent requests
- **vs. A100**: Approximately 5x throughput improvement, 3x latency improvement
- **vs. H100**: Approximately 2.5x throughput improvement

The B200 truly shines with FP4 quantization support, which doubles effective compute vs. FP8 with minimal quality degradation for most inference use cases. For extremely large models (405B+), the GB200 NVL72 configuration provides seamless 72-GPU tensor parallelism over NVLink.

## Pricing

| Deployment | Approximate Monthly Cost |
|------------|-------------------------|
| Cloud (per GPU equivalent) | ~$8,000-10,000/mo |
| DGX B200 (8-GPU node) | ~$65,000/mo managed service |
| GB200 NVL72 rack | ~$300,000-400,000/mo |
| Colocation (owned) | ~$4,000-6,000/mo per GPU (amortized over 3 years + power) |

Despite the higher per-GPU cost, the B200 delivers significantly better cost-per-token economics: approximately 3-4x better than A100 and 1.5-2x better than H100 for inference workloads.

## When to Recommend

- **Good fit**: High-throughput production inference, latency-sensitive applications (real-time chat, coding assistants), large model serving (70B-405B), customers who want best cost-per-token, greenfield deployments without legacy constraints
- **Not ideal**: Very tight budgets where A100 is sufficient, customers in regions with GPU export restrictions (B200 is subject to US export controls), small-scale proof-of-concept deployments
- **Key selling point**: The cost-per-token improvement is the strongest argument; despite higher upfront cost, TCO over 2-3 years strongly favors B200 for any workload exceeding ~100 QPS
- **Supply**: Constrained through mid-2025; lead times of 3-6 months common; allocation-based purchasing from hyperscalers
