---
title: "Inference Architecture Patterns"
category: "solutions"
vendor: "internal"
---

## Overview

Deploying large language model inference at scale requires careful architectural decisions around deployment mode, load balancing, model placement, and fault tolerance. The right architecture depends on the customer's scale, latency requirements, model complexity, and operational maturity. This document covers the three primary deployment modes and common architecture patterns used in production AI inference systems.

Pre-sales engineers should understand these patterns to design solutions that match customer requirements without over-engineering (which inflates cost) or under-engineering (which causes production incidents).

## Deployment Modes

### Single-Node Inference

The simplest deployment mode: one server with 1-8 GPUs serving a single model.

**Configuration:**
- 1 model instance on 1-8 GPUs (tensor parallelism for large models)
- Direct API endpoint or behind a simple reverse proxy
- No model replication; throughput limited to single-node capacity

**Capacity Planning:**
- A100 8-GPU node: ~320 QPS (40 QPS/GPU x 8) for 7B models, ~40 QPS for 70B models (TP=4, 2 replicas)
- B200 8-GPU node: ~1,600 QPS for 7B models, ~200 QPS for 70B models (TP=4, 2 replicas)

**Best for:** Development, small-scale production (<100 QPS), proof-of-concept deployments, internal tools.

### Distributed Inference

Multiple nodes working together, either serving replicated model instances or performing multi-node tensor/pipeline parallelism for very large models.

**Configuration:**
- Load balancer distributing requests across N identical model replicas
- Each replica on its own node (or GPU subset)
- Optional: multi-node tensor parallelism for 100B+ models (requires high-bandwidth interconnect)

**Capacity Planning:**
- Linear scaling: N replicas = N x single-node throughput
- Load balancer overhead: ~2-5% throughput reduction
- Recommended: minimum 2 replicas for high availability

**Best for:** Production workloads (100-10,000 QPS), customer-facing APIs, SLA-bound deployments.

### Hybrid Deployment

Combines on-premises GPU infrastructure with cloud burst capacity. The on-premises cluster handles baseline load, and cloud instances absorb traffic spikes.

**Configuration:**
- On-premises cluster: handles P50 load (baseline capacity)
- Cloud burst: auto-scales to handle P95-P99 peaks
- Intelligent router: directs requests based on current load and latency targets
- Typically requires model deployment automation (containers, Kubernetes + GPU operator)

**Cost Model:**
- On-premises: lower cost-per-query at high utilization (>70%)
- Cloud burst: higher per-query cost but zero cost when idle
- Break-even: typically at 60-70% average utilization, on-premises becomes cheaper

**Best for:** Variable-load production workloads, cost optimization for predictable base + spiky peak patterns.

## Architecture Patterns

### Pattern 1: Model Router

Multiple models behind a single API endpoint, with an intelligent router selecting the appropriate model based on request characteristics.

```
Client -> Router -> Model A (fast, small) -> Response
                 -> Model B (accurate, large) -> Response
```

**Use cases:** Tiered quality (fast responses for simple queries, large model for complex ones), A/B testing, gradual model migration.

### Pattern 2: Prefill-Decode Disaggregation

Separate GPU pools for the prefill (prompt processing) and decode (token generation) phases.

- **Prefill pool**: Compute-bound; benefits from high FLOPS GPUs
- **Decode pool**: Memory-bandwidth-bound; benefits from high memory bandwidth

**Use cases:** Ultra-high-throughput deployments (>1,000 QPS), workloads with long prompts and short outputs. Emerging pattern supported by recent vLLM and SGLang versions.

### Pattern 3: KV Cache Offloading

Store KV cache on CPU memory or SSD when GPU memory is exhausted, swapping back as needed.

**Use cases:** Long-context workloads (32K-128K tokens), maximizing concurrent request capacity on memory-limited GPUs (A100 80GB).

### Pattern 4: Speculative Decoding

A small "draft" model generates candidate tokens that the large "target" model verifies in parallel, achieving 1.5-2.5x decode speedup.

**Use cases:** Latency-sensitive applications, real-time chat, coding assistants.

## Capacity Planning Formula

```
Required GPUs = (Peak QPS * Safety Margin) / (QPS per GPU * Framework Multiplier)

Where:
- Peak QPS: Maximum expected queries per second
- Safety Margin: 1.3-1.5x (for headroom and fault tolerance)
- QPS per GPU: Base hardware throughput (see hardware docs)
- Framework Multiplier: 1.0 (vLLM), 1.25 (TensorRT-LLM), 1.1 (SGLang)
```

## When to Recommend Each Pattern

| Customer Profile | Recommended Architecture |
|-----------------|------------------------|
| Startup, <50 QPS | Single-node, vLLM |
| Enterprise, 100-500 QPS | Distributed (2-4 replicas), vLLM or TensorRT-LLM |
| Large enterprise, 500-5000 QPS | Distributed + prefill/decode disaggregation |
| Variable load, cost-sensitive | Hybrid (on-prem base + cloud burst) |
| Multi-model serving | Model router pattern |
| Ultra-low latency | Speculative decoding + TensorRT-LLM |
