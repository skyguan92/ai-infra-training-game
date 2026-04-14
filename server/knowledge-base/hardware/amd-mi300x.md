---
title: "AMD MI300X"
category: "hardware"
vendor: "AMD"
---

## Overview

The AMD Instinct MI300X is AMD's flagship datacenter GPU for AI workloads, based on the CDNA 3 architecture. Released in late 2023, it is AMD's most competitive offering against NVIDIA's H100 for inference and training. The MI300X features a chiplet-based design with 192 GB of HBM3 memory -- matching the B200's capacity at a significantly lower price point, making it an attractive option for memory-bound inference workloads.

The MI300X uses the ROCm software stack, which has made significant strides in compatibility but still trails CUDA in ecosystem maturity. Major frameworks (PyTorch, vLLM, TensorFlow) now have first-class ROCm support, though some specialized libraries and quantization tools may require additional integration work.

## Key Specifications

| Spec | Value |
|------|-------|
| Architecture | AMD CDNA 3 (chiplet design) |
| GPU Memory | 192 GB HBM3 |
| Memory Bandwidth | 5,300 GB/s |
| FP16 | 1,300 TFLOPS |
| FP8 | 2,600 TFLOPS |
| INT8 | 2,600 TOPS |
| TDP | 750W |
| Infinity Fabric | 896 GB/s (8-GPU) |
| PCIe | Gen5 x16 |
| Form Factors | OAM (Universal Baseboard) |

## Performance

For large language model inference (e.g., LLaMA-2 70B with vLLM + ROCm, FP16/FP8):

- **Throughput**: ~70 QPS per GPU for chat workloads (512 input / 128 output tokens)
- **Time to First Token (TTFT)**: ~60ms at moderate load
- **Inter-Token Latency (ITL)**: ~18-25ms per token
- **Max Context**: Comfortable with 32K-128K due to 192GB memory
- **Batch Size Sweet Spot**: 16-32 concurrent requests
- **vs. A100**: Approximately 1.7x throughput, significantly better memory capacity
- **vs. H100**: Approximately 0.85-0.95x throughput at ~60-70% of the price

The MI300X's primary advantage is its 192GB memory, which allows serving 70B models on a single GPU without tensor parallelism overhead. For memory-bound workloads (long context, large batch KV cache), the MI300X can match or exceed H100 throughput.

## Pricing

| Deployment | Approximate Monthly Cost |
|------------|-------------------------|
| Cloud (per GPU equivalent) | ~$4,500-6,000/mo |
| 8-GPU node (managed) | ~$38,000/mo |
| Colocation (owned) | ~$2,500-3,500/mo per GPU (amortized) |

The MI300X typically offers 25-35% lower cost than equivalent NVIDIA H100 configurations, making it the value proposition leader in the current generation.

## When to Recommend

- **Good fit**: Cost-conscious customers who need large memory capacity, workloads where memory bandwidth is the bottleneck (long-context inference, large batch sizes), organizations willing to invest in ROCm ecosystem, multi-vendor strategy to reduce NVIDIA dependency
- **Not ideal**: Customers requiring maximum absolute performance regardless of cost (B200 wins), teams with deep CUDA/TensorRT expertise and no ROCm experience, workloads requiring NVIDIA-specific features (MIG, TensorRT-LLM exclusive optimizations)
- **Key selling point**: 192GB memory at a significantly lower price than NVIDIA alternatives; single-GPU 70B model serving without tensor parallelism
- **Risk factors**: ROCm ecosystem maturity (improving rapidly but still gaps), smaller community support, fewer pre-optimized inference templates
- **Supply**: Generally better availability than NVIDIA equivalents; AMD has been aggressive in building out supply chains with cloud providers (Microsoft Azure, Oracle Cloud)
