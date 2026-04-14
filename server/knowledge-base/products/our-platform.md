---
title: "Our Inference Platform"
category: "products"
vendor: "internal"
---

## Overview

Our AI inference platform is an enterprise-grade solution for deploying, managing, and optimizing large language model inference at scale. The platform abstracts away infrastructure complexity, allowing customers to focus on model selection and application integration while we handle hardware optimization, auto-scaling, monitoring, and cost management.

The platform supports multiple hardware backends (NVIDIA, AMD, Huawei Ascend, Cambricon), multiple inference frameworks (vLLM, TensorRT-LLM, SGLang), and provides a unified API layer with OpenAI-compatible endpoints. This multi-hardware, multi-framework approach is our primary differentiator against competitors who are locked to a single vendor ecosystem.

## Key Capabilities

### 1. Multi-Hardware Orchestration

- **Unified abstraction**: Single API across NVIDIA, AMD, Huawei, and Cambricon accelerators
- **Hardware-aware scheduling**: Automatically routes requests to optimal hardware based on model requirements, latency targets, and cost constraints
- **Mixed-cluster support**: Run different hardware types in the same cluster, with intelligent workload placement
- **Seamless migration**: Move workloads between hardware types without application changes

### 2. Intelligent Model Serving

- **Auto-framework selection**: Automatically selects the best inference framework for the given model + hardware combination
- **Dynamic batching**: Continuous batching with configurable latency/throughput trade-offs
- **Multi-model serving**: Run multiple models on the same cluster with resource isolation
- **Model router**: Built-in routing logic to direct requests to appropriate model tier (small/fast vs. large/accurate)
- **A/B testing**: Canary deployments for model version upgrades with automatic rollback

### 3. Auto-Scaling and Resource Management

- **Predictive scaling**: ML-based traffic prediction scales GPU resources before demand spikes
- **GPU utilization optimization**: Target 80%+ GPU utilization through bin-packing and request scheduling
- **Spot/preemptible integration**: Automatically leverages cheap cloud GPU instances for burst capacity
- **Cluster auto-provisioning**: Spin up new GPU nodes on cloud providers when on-premises capacity is exhausted (hybrid mode)

### 4. Observability and Cost Management

- **Real-time dashboards**: QPS, latency (TTFT, ITL), GPU utilization, memory usage, queue depth
- **Per-model cost tracking**: Attribute infrastructure costs to individual models, teams, or customers
- **Cost anomaly detection**: Alerts when cost-per-token deviates from baseline
- **Capacity planning**: Predictive modeling for future GPU requirements based on usage trends

### 5. Enterprise Features

- **Multi-tenant isolation**: Separate resource pools, rate limits, and billing per tenant
- **RBAC**: Role-based access control with SSO integration (LDAP, SAML, OIDC)
- **Audit logging**: Complete audit trail of model deployments, configuration changes, and API access
- **SLA management**: Configurable latency and availability SLAs per endpoint with automatic alerting

## Architecture

```
[Client Apps] -> [API Gateway] -> [Model Router] -> [Inference Workers]
                                                      |-- vLLM (NVIDIA)
                                                      |-- TensorRT-LLM (NVIDIA)
                                                      |-- vLLM (AMD)
                                                      |-- MindSpore (Ascend)
                  [Control Plane]
                    |-- Scheduler
                    |-- Autoscaler
                    |-- Monitor
                    |-- Cost Tracker
```

## Pricing

Our platform uses a tiered licensing model:

| Tier | GPU Count | Monthly License | Includes |
|------|-----------|-----------------|----------|
| Starter | 1-8 GPUs | $5,000/mo | Core serving, monitoring, email support |
| Professional | 9-32 GPUs | $15,000/mo | + Auto-scaling, multi-model, 8x5 support |
| Enterprise | 33+ GPUs | Custom | + Multi-hardware, hybrid cloud, 24x7 support, SLA |

Platform licensing is separate from hardware/cloud costs. We also offer a managed service option where we operate the entire stack (hardware + platform + operations) for a per-GPU all-inclusive monthly fee.

## Competitive Advantages

1. **Multi-hardware support**: Only platform that natively supports NVIDIA, AMD, and domestic Chinese GPUs in a single deployment
2. **Framework-agnostic**: Automatically selects and optimizes across vLLM, TensorRT-LLM, and SGLang
3. **Hybrid cloud native**: Seamless burst from on-premises to cloud without application changes
4. **TCO transparency**: Built-in cost tracking and optimization recommendations
5. **China market ready**: Full domestic GPU support with local compliance features

## When to Position

- **Against pure cloud (AWS SageMaker, Azure ML)**: Emphasize cost savings at scale (30-50% TCO reduction), multi-cloud flexibility, and on-premises option for data sovereignty
- **Against open-source DIY (raw vLLM/TGI)**: Emphasize operational burden reduction, enterprise features, and support SLA
- **Against NVIDIA-only solutions (DGX Cloud, NVIDIA AI Enterprise)**: Emphasize multi-hardware flexibility and cost optimization through hardware arbitrage
- **Against Chinese competitors (Huawei ModelArts)**: Emphasize multi-vendor hardware support (not locked to Ascend) and international technology compatibility
