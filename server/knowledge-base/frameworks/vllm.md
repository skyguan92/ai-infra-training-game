---
title: "vLLM"
category: "frameworks"
vendor: "open-source"
---

## Overview

vLLM is an open-source, high-throughput inference engine for large language models, originally developed at UC Berkeley. It introduced PagedAttention, a novel attention algorithm that manages KV cache memory in non-contiguous blocks (similar to OS virtual memory paging), dramatically reducing memory waste and enabling higher batch sizes. Since its release in 2023, vLLM has become the de facto standard for production LLM serving.

vLLM supports a broad range of model architectures (LLaMA, Mistral, Qwen, ChatGLM, GPT-NeoX, Falcon, etc.) and hardware platforms (NVIDIA CUDA, AMD ROCm, Intel Gaudi, and experimentally AWS Neuron). It provides an OpenAI-compatible API server out of the box, making it a drop-in replacement for many existing deployments.

## Key Features

- **PagedAttention**: Near-zero memory waste for KV cache, enabling 2-4x more concurrent requests vs. naive implementations
- **Continuous Batching**: Dynamic request scheduling that maximizes GPU utilization by adding new requests to running batches
- **Tensor Parallelism**: Multi-GPU serving with automatic model sharding across 2, 4, or 8 GPUs
- **Quantization Support**: GPTQ, AWQ, SqueezeLLM, FP8, and GGUF formats
- **Speculative Decoding**: Draft model acceleration for faster token generation
- **Prefix Caching**: Automatic KV cache reuse for shared prompt prefixes (system prompts, few-shot examples)
- **OpenAI-Compatible API**: `/v1/chat/completions` and `/v1/completions` endpoints
- **Structured Output**: JSON schema-constrained generation with Outlines integration

## Performance Multiplier

**Baseline multiplier: 1.0x** (vLLM is the reference standard for performance comparisons)

Typical throughput on NVIDIA A100 80GB (LLaMA-2 70B, 4-GPU TP, FP16):
- ~40 QPS with continuous batching
- ~200 concurrent users at acceptable latency (<2s TTFT)
- Memory efficiency: 90-95% KV cache utilization

## Hardware Compatibility

| Platform | Support Level |
|----------|--------------|
| NVIDIA CUDA (A100, H100, B200) | Full production support |
| AMD ROCm (MI300X) | Production support (since v0.4+) |
| Intel Gaudi 2/3 | Experimental |
| AWS Neuron (Inferentia/Trainium) | Experimental |
| Huawei Ascend | Community patches, not official |

## Deployment

```bash
# Basic serving
python -m vllm.serve --model meta-llama/Llama-2-70b-chat-hf --tensor-parallel-size 4

# With quantization
python -m vllm.serve --model TheBloke/Llama-2-70B-Chat-AWQ --quantization awq

# Docker
docker run --gpus all -p 8000:8000 vllm/vllm-openai --model meta-llama/Llama-2-70b-chat-hf
```

## When to Recommend

- **Good fit**: Any production LLM inference deployment; first choice for most customers due to broad compatibility, active community, and proven reliability. Especially strong for multi-model serving, heterogeneous hardware environments, and teams that value open-source flexibility.
- **Not ideal**: NVIDIA-exclusive deployments where maximum absolute performance is critical (TensorRT-LLM may be 10-25% faster); extremely latency-sensitive applications where every millisecond matters.
- **Key selling point**: Lowest operational risk, broadest hardware support, fastest iteration cycle (weekly releases), largest community for troubleshooting.
- **Licensing**: Apache 2.0, fully open-source with no commercial restrictions.
