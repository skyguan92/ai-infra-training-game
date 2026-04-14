import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import fs from 'fs';
import path from 'path';
import os from 'os';
import type { DocChunk } from '@server/knowledge/loader';
import { loadKnowledgeBase } from '@server/knowledge/loader';
import { KnowledgeRetriever } from '@server/knowledge/retriever';

// Inline test documents — no dependency on actual knowledge base files
const testDocs: DocChunk[] = [
  {
    filePath: 'hardware/nvidia-a100.md',
    title: 'NVIDIA A100 80GB',
    category: 'hardware',
    vendor: 'NVIDIA',
    content:
      'The A100 is a datacenter GPU designed for AI training and inference workloads. ' +
      'It features 80GB of HBM2e memory and delivers approximately 40 QPS for large language model inference. ' +
      'The A100 supports multi-instance GPU (MIG) partitioning for flexible resource allocation.',
  },
  {
    filePath: 'hardware/huawei-ascend-910c.md',
    title: 'Huawei Ascend 910C',
    category: 'hardware',
    vendor: 'Huawei',
    content:
      'Domestic AI chip designed for inference workloads in the Chinese market. ' +
      'The Ascend 910C features 64GB HBM2e memory and delivers approximately 55 QPS. ' +
      'It is a key component of Huawei domestic AI infrastructure strategy.',
  },
  {
    filePath: 'hardware/nvidia-b200.md',
    title: 'NVIDIA B200',
    category: 'hardware',
    vendor: 'NVIDIA',
    content:
      'The B200 is the next-generation Blackwell GPU from NVIDIA. ' +
      'It features 192GB of HBM3e memory and delivers approximately 200 QPS for inference. ' +
      'The B200 represents a significant leap in inference throughput over the A100.',
  },
  {
    filePath: 'frameworks/vllm.md',
    title: 'vLLM',
    category: 'frameworks',
    vendor: 'open-source',
    content:
      'High-throughput inference framework with PagedAttention for efficient memory management. ' +
      'vLLM supports a wide range of GPU hardware and provides continuous batching for maximum throughput. ' +
      'It is the de facto standard framework for LLM serving in production.',
  },
  {
    filePath: 'solutions/tco-model.md',
    title: 'TCO Calculation Model',
    category: 'solutions',
    vendor: 'internal',
    content:
      'Total cost of ownership calculation methodology for AI inference deployments. ' +
      'Includes hardware cost, electricity, cooling, networking, and software licensing. ' +
      'The TCO model helps pre-sales engineers provide accurate cost projections to clients.',
  },
];

describe('KnowledgeRetriever', () => {
  it('search returns results sorted by relevance', () => {
    const retriever = new KnowledgeRetriever(testDocs);
    const results = retriever.search('NVIDIA GPU inference');

    expect(results.length).toBeGreaterThan(0);
    // Results should be sorted descending by score
    for (let i = 1; i < results.length; i++) {
      expect(results[i - 1].score).toBeGreaterThanOrEqual(results[i].score);
    }
  });

  it('directory scope filtering works', () => {
    const retriever = new KnowledgeRetriever(testDocs);
    const results = retriever.search('inference', { directories: ['hardware/'] });

    expect(results.length).toBeGreaterThan(0);
    for (const result of results) {
      expect(result.filePath).toContain('hardware/');
    }
  });

  it('empty query returns empty results', () => {
    const retriever = new KnowledgeRetriever(testDocs);
    const results = retriever.search('');
    expect(results).toEqual([]);
  });

  it('topN limits number of results', () => {
    const retriever = new KnowledgeRetriever(testDocs);
    const results = retriever.search('inference GPU', { topN: 2 });
    expect(results.length).toBeLessThanOrEqual(2);
  });

  it('title match boosts relevance score', () => {
    const retriever = new KnowledgeRetriever(testDocs);

    // 'vLLM' appears in the title of the vLLM doc and nowhere else significant
    const results = retriever.search('vLLM');

    expect(results.length).toBeGreaterThan(0);
    expect(results[0].title).toBe('vLLM');
  });

  it('search with directory scope excludes non-matching docs', () => {
    const retriever = new KnowledgeRetriever(testDocs);
    const results = retriever.search('inference', {
      directories: ['frameworks/'],
      topN: 10,
    });

    for (const result of results) {
      expect(result.filePath.startsWith('frameworks/')).toBe(true);
    }
  });

  it('returns correct shape for SearchResult', () => {
    const retriever = new KnowledgeRetriever(testDocs);
    const results = retriever.search('A100');

    expect(results.length).toBeGreaterThan(0);
    const first = results[0];
    expect(first).toHaveProperty('filePath');
    expect(first).toHaveProperty('title');
    expect(first).toHaveProperty('content');
    expect(first).toHaveProperty('score');
    expect(typeof first.score).toBe('number');
    expect(first.score).toBeGreaterThan(0);
  });
});

describe('loadKnowledgeBase', () => {
  let tmpDir: string;

  beforeAll(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kb-test-'));

    // Create subdirectory structure
    fs.mkdirSync(path.join(tmpDir, 'hardware'), { recursive: true });
    fs.mkdirSync(path.join(tmpDir, 'frameworks'), { recursive: true });

    // Write test markdown files with frontmatter
    fs.writeFileSync(
      path.join(tmpDir, 'hardware', 'test-gpu.md'),
      `---
title: "Test GPU X1"
category: "hardware"
vendor: "TestCorp"
---

## Overview
The Test GPU X1 is a fictional datacenter GPU for testing the loader.

## Key Specifications
- Memory: 80GB HBM3
- QPS: ~100
`,
    );

    fs.writeFileSync(
      path.join(tmpDir, 'frameworks', 'test-framework.md'),
      `---
title: "TestServe"
category: "frameworks"
vendor: "open-source"
---

## Overview
TestServe is a fictional inference framework for testing.
`,
    );
  });

  afterAll(() => {
    // Clean up temp directory
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('loads and parses markdown files with frontmatter', () => {
    const docs = loadKnowledgeBase(tmpDir);

    expect(docs.length).toBe(2);

    const gpu = docs.find((d) => d.title === 'Test GPU X1');
    expect(gpu).toBeDefined();
    expect(gpu!.category).toBe('hardware');
    expect(gpu!.vendor).toBe('TestCorp');
    expect(gpu!.content).toContain('Test GPU X1 is a fictional datacenter GPU');
    expect(gpu!.filePath).toContain('hardware/test-gpu.md');
  });

  it('walks subdirectories recursively', () => {
    const docs = loadKnowledgeBase(tmpDir);
    const categories = docs.map((d) => d.category);
    expect(categories).toContain('hardware');
    expect(categories).toContain('frameworks');
  });

  it('content does not include frontmatter delimiters', () => {
    const docs = loadKnowledgeBase(tmpDir);
    for (const doc of docs) {
      expect(doc.content).not.toContain('---');
    }
  });
});
