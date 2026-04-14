---
title: "TensorRT-LLM"
category: "frameworks"
vendor: "NVIDIA"
---

## Overview

TensorRT-LLM is NVIDIA's proprietary high-performance inference framework specifically optimized for large language models on NVIDIA GPUs. Built on top of NVIDIA's TensorRT deep learning compiler, it provides highly optimized CUDA kernels, custom attention implementations, and tight integration with NVIDIA hardware features (Tensor Cores, NVLink, MIG). TensorRT-LLM consistently delivers the highest throughput and lowest latency on NVIDIA hardware compared to any other serving framework.

However, this performance advantage comes with trade-offs: TensorRT-LLM is NVIDIA-hardware-only, requires a model compilation step (engine building) that can take 30-60 minutes per model configuration, and has a steeper learning curve than vLLM. It is best suited for production deployments where the workload is stable and maximum performance on NVIDIA GPUs is the priority.

## Key Features

- **Optimized CUDA Kernels**: Hand-tuned attention, MLP, and normalization kernels that exploit NVIDIA Tensor Core architecture
- **In-Flight Batching**: NVIDIA's implementation of continuous batching with priority scheduling
- **FP8 & FP4 Native Support**: First-class support for Hopper/Blackwell reduced-precision formats
- **Paged KV Cache**: Efficient memory management (inspired by vLLM's PagedAttention)
- **Multi-GPU & Multi-Node**: Tensor parallelism and pipeline parallelism with NVLink and NVSwitch optimization
- **Quantization**: SmoothQuant, GPTQ, AWQ, FP8 post-training quantization, and FP4 (Blackwell)
- **Speculative Decoding**: Medusa, Eagle, and draft-model approaches
- **NVIDIA Triton Integration**: Production serving through Triton Inference Server with dynamic batching, model versioning, and ensemble pipelines

## Performance Multiplier

**Performance multiplier: 1.25x** relative to vLLM on the same NVIDIA hardware.

Typical throughput on NVIDIA A100 80GB (LLaMA-2 70B, 4-GPU TP, FP16/INT8):
- ~50 QPS with in-flight batching (vs. ~40 QPS vLLM)
- ~15-20% lower TTFT than vLLM
- ~10-15% lower ITL than vLLM

On NVIDIA H100/B200 with FP8, the advantage grows to 1.3-1.4x due to better utilization of hardware-specific features.

## Hardware Compatibility

| Platform | Support Level |
|----------|--------------|
| NVIDIA CUDA (A100, H100, B200) | Full production support |
| NVIDIA Jetson (Orin) | Limited support for edge models |
| AMD ROCm | Not supported |
| Intel/Huawei/Cambricon | Not supported |

## Deployment

```bash
# Step 1: Build engine (offline, takes 30-60 min)
trtllm-build --model_dir ./llama-70b \
  --output_dir ./engine \
  --tp_size 4 \
  --dtype float16 \
  --use_gpt_attention_plugin

# Step 2: Serve with Triton
python scripts/launch_triton_server.py \
  --model_repo ./triton_model_repo \
  --tensorrt_llm_model_name llama-70b

# Or use the built-in server
python -m tensorrt_llm.commands.serve --engine_dir ./engine
```

## When to Recommend

- **Good fit**: NVIDIA-exclusive infrastructure, performance-critical production deployments, customers already invested in NVIDIA ecosystem (Triton, NGC, DGX), latency-sensitive applications where 10-25% improvement matters, large-scale deployments where the performance gain translates to significant cost savings (fewer GPUs needed)
- **Not ideal**: Multi-vendor hardware environments (AMD, Huawei), rapid model iteration environments (engine rebuild overhead), small teams without NVIDIA expertise, proof-of-concept or experimentation phases
- **Key selling point**: Maximum performance on NVIDIA hardware, backed by NVIDIA support (for enterprise customers), tight integration with NVIDIA infrastructure tooling
- **Risk factors**: Vendor lock-in to NVIDIA, engine rebuild required for model changes, steeper learning curve, closed-source core components
- **Licensing**: Mixed -- open-source components on GitHub, but core TensorRT library is proprietary NVIDIA software (free to use on NVIDIA hardware)
