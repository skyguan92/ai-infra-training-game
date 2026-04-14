import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { gameState } from '../services/gameState';
import type { ProposalConfig, ProposalEstimate } from '@shared/types';

const HARDWARE_OPTIONS = [
  { id: 'nvidia_a100_80gb', name: 'NVIDIA A100 80GB' },
  { id: 'nvidia_h100_80gb', name: 'NVIDIA H100 80GB' },
  { id: 'nvidia_b200', name: 'NVIDIA B200' },
  { id: 'amd_mi300x', name: 'AMD MI300X' },
  { id: 'huawei_ascend_910c', name: 'Huawei Ascend 910C' },
  { id: 'cambricon_590', name: 'Cambricon MLU590' },
];

const FRAMEWORK_OPTIONS = [
  { id: 'vllm', name: 'vLLM' },
  { id: 'tensorrt_llm', name: 'TensorRT-LLM' },
  { id: 'sglang', name: 'SGLang' },
  { id: 'mindspore', name: 'MindSpore' },
];

const selectStyle: React.CSSProperties = {
  width: '100%',
  padding: '8px 12px',
  background: '#111122',
  color: '#ddd',
  border: '1px solid #444',
  borderRadius: 4,
  fontSize: 14,
  marginBottom: 12,
  marginTop: 4,
};

const textareaStyle: React.CSSProperties = {
  width: '100%',
  padding: '8px 12px',
  background: '#111122',
  color: '#ddd',
  border: '1px solid #444',
  borderRadius: 4,
  fontSize: 14,
  resize: 'vertical',
  fontFamily: 'inherit',
  marginBottom: 12,
  marginTop: 4,
};

const buttonStyle: React.CSSProperties = {
  padding: '10px 20px',
  border: 'none',
  borderRadius: 4,
  fontSize: 14,
  cursor: 'pointer',
  color: '#fff',
  background: '#4488ff',
  flex: 1,
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 12,
  color: '#999',
  marginTop: 8,
  marginBottom: 2,
  textTransform: 'uppercase',
  letterSpacing: 1,
};

interface Props {
  onClose: () => void;
}

export function SolutionBuilder({ onClose }: Props) {
  const [config, setConfig] = useState<ProposalConfig>({
    hardwareId: 'nvidia_a100_80gb',
    hardwareQuantity: 1,
    frameworkId: 'vllm',
    deploymentMode: 'single',
    highlights: '',
  });
  const [estimate, setEstimate] = useState<ProposalEstimate | null>(null);

  // Auto-fetch estimate on config change (debounced)
  useEffect(() => {
    const timer = setTimeout(() => {
      api.estimateSolution(config).then(setEstimate).catch(console.error);
    }, 300);
    return () => clearTimeout(timer);
  }, [config.hardwareId, config.hardwareQuantity, config.frameworkId, config.deploymentMode]);

  return (
    <div
      style={{
        width: 700,
        maxHeight: '80vh',
        background: '#1a1a2e',
        color: '#ddd',
        padding: 24,
        borderRadius: 8,
        overflow: 'auto',
        border: '1px solid #333',
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h2 style={{ margin: 0, color: '#4488ff', fontSize: 20 }}>Solution Builder</h2>
        <button
          onClick={onClose}
          style={{ background: 'none', border: 'none', color: '#888', fontSize: 20, cursor: 'pointer' }}
        >
          ✕
        </button>
      </div>

      {/* Hardware selector */}
      <label style={labelStyle}>Hardware</label>
      <select
        value={config.hardwareId}
        onChange={(e) => setConfig({ ...config, hardwareId: e.target.value })}
        style={selectStyle}
      >
        {HARDWARE_OPTIONS.map((h) => (
          <option key={h.id} value={h.id}>
            {h.name}
          </option>
        ))}
      </select>

      {/* Quantity */}
      <label style={labelStyle}>Quantity</label>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12, marginTop: 4 }}>
        <button
          onClick={() => setConfig({ ...config, hardwareQuantity: Math.max(1, config.hardwareQuantity - 1) })}
          style={{
            width: 32,
            height: 32,
            background: '#111122',
            color: '#ddd',
            border: '1px solid #444',
            borderRadius: 4,
            fontSize: 16,
            cursor: 'pointer',
          }}
        >
          -
        </button>
        <span style={{ fontSize: 18, minWidth: 24, textAlign: 'center' }}>{config.hardwareQuantity}</span>
        <button
          onClick={() => setConfig({ ...config, hardwareQuantity: config.hardwareQuantity + 1 })}
          style={{
            width: 32,
            height: 32,
            background: '#111122',
            color: '#ddd',
            border: '1px solid #444',
            borderRadius: 4,
            fontSize: 16,
            cursor: 'pointer',
          }}
        >
          +
        </button>
      </div>

      {/* Framework chip selector */}
      <label style={labelStyle}>Framework</label>
      <div style={{ display: 'flex', gap: 8, marginBottom: 12, marginTop: 4, flexWrap: 'wrap' }}>
        {FRAMEWORK_OPTIONS.map((f) => (
          <button
            key={f.id}
            onClick={() => setConfig({ ...config, frameworkId: f.id })}
            style={{
              padding: '6px 14px',
              border: config.frameworkId === f.id ? '2px solid #4488ff' : '1px solid #555',
              background: config.frameworkId === f.id ? '#223355' : '#1a1a2e',
              color: '#ddd',
              cursor: 'pointer',
              borderRadius: 4,
              fontSize: 13,
            }}
          >
            {f.name}
          </button>
        ))}
      </div>

      {/* Deployment mode */}
      <label style={labelStyle}>Deployment</label>
      <select
        value={config.deploymentMode}
        onChange={(e) => setConfig({ ...config, deploymentMode: e.target.value as ProposalConfig['deploymentMode'] })}
        style={selectStyle}
      >
        <option value="single">Single Node</option>
        <option value="distributed">Distributed</option>
        <option value="hybrid">Hybrid</option>
      </select>

      {/* Highlights */}
      <label style={labelStyle}>Highlights</label>
      <textarea
        value={config.highlights}
        onChange={(e) => setConfig({ ...config, highlights: e.target.value })}
        placeholder="Key selling points..."
        rows={3}
        style={textareaStyle}
      />

      {/* Live Estimate Panel */}
      {estimate && (
        <div style={{ background: '#111122', padding: 12, borderRadius: 4, marginTop: 4 }}>
          <h3 style={{ color: '#44cc88', margin: '0 0 8px 0', fontSize: 15 }}>Estimate</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 16px', fontSize: 13 }}>
            <div>Monthly Cost: <span style={{ color: '#f0c040' }}>{estimate.monthlyCost.toLocaleString()}</span></div>
            <div>QPS: <span style={{ color: '#44cc88' }}>{estimate.estimatedQPS}</span></div>
            <div>TTFT: <span style={{ color: '#44cc88' }}>{estimate.estimatedTTFT}ms</span></div>
            <div>Cost/1K req: <span style={{ color: '#f0c040' }}>{estimate.costPer1K.toFixed(4)}</span></div>
            <div style={{ gridColumn: '1 / -1' }}>
              Annual TCO: <span style={{ color: '#f0c040' }}>{estimate.annualTCO.toLocaleString()}</span>
            </div>
          </div>
        </div>
      )}

      {/* Action buttons */}
      <div style={{ display: 'flex', gap: 12, marginTop: 16 }}>
        <button style={buttonStyle}>Ask Director to Review</button>
        <button
          style={{ ...buttonStyle, background: '#44cc88' }}
          onClick={() => {
            const proposalSummary = `Hardware: ${config.hardwareId} x${config.hardwareQuantity}, Framework: ${config.frameworkId}, Mode: ${config.deploymentMode}. ${config.highlights}`;
            const missionId = gameState.currentMissionId || 'ch1_mission1';
            window.dispatchEvent(new CustomEvent('overlay:meeting', {
              detail: { missionId, proposalSummary },
            }));
          }}
        >
          Submit to Client
        </button>
      </div>
    </div>
  );
}
