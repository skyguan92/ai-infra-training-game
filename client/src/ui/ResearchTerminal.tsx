import React, { useState } from 'react';
import { api } from '../services/api';

const inputStyle: React.CSSProperties = {
  flex: 1,
  padding: '8px 12px',
  background: '#0d1a0d',
  color: '#ddd',
  border: '1px solid #444',
  borderRadius: 4,
  fontSize: 14,
  fontFamily: 'inherit',
  outline: 'none',
};

const searchButtonStyle: React.CSSProperties = {
  padding: '8px 16px',
  background: '#44cc88',
  color: '#fff',
  border: 'none',
  borderRadius: 4,
  fontSize: 14,
  cursor: 'pointer',
  whiteSpace: 'nowrap',
};

interface SearchResult {
  query: string;
  summary: string;
  sources: { title: string; url: string; snippet: string }[];
}

interface Props {
  onClose: () => void;
}

export function ResearchTerminal({ onClose }: Props) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);

  const handleSearch = async () => {
    if (!query.trim()) return;
    setLoading(true);
    try {
      const result = await api.research(query, 'player1', null);
      setResults([{ query, ...result }, ...results]);
      setQuery('');
    } catch (_err) {
      setResults([
        { query, summary: 'Search failed. Is the server running?', sources: [] },
        ...results,
      ]);
    }
    setLoading(false);
  };

  return (
    <div
      style={{
        width: 600,
        maxHeight: '80vh',
        background: '#1a2a1a',
        color: '#ddd',
        padding: 24,
        borderRadius: 8,
        overflow: 'auto',
        border: '1px solid #333',
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h2 style={{ margin: 0, color: '#44cc88', fontSize: 20 }}>Research Terminal</h2>
        <button
          onClick={onClose}
          style={{ background: 'none', border: 'none', color: '#888', fontSize: 20, cursor: 'pointer' }}
        >
          ✕
        </button>
      </div>

      {/* Search input */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
          placeholder="Search AI infrastructure topics..."
          style={inputStyle}
        />
        <button onClick={handleSearch} disabled={loading} style={{
          ...searchButtonStyle,
          opacity: loading ? 0.6 : 1,
          cursor: loading ? 'default' : 'pointer',
        }}>
          {loading ? '...' : 'Search'}
        </button>
      </div>

      {/* Results */}
      {results.length === 0 && (
        <div style={{ color: '#666', fontSize: 13, textAlign: 'center', padding: 24 }}>
          Search for hardware specs, framework comparisons, deployment strategies...
        </div>
      )}
      {results.map((r, i) => (
        <div key={i} style={{ background: '#0d1a0d', padding: 12, borderRadius: 4, marginBottom: 8 }}>
          <div style={{ color: '#44cc88', fontSize: 12, marginBottom: 4 }}>Q: {r.query}</div>
          <div style={{ fontSize: 13, lineHeight: 1.5 }}>{r.summary}</div>
          {r.sources.length > 0 && (
            <div style={{ marginTop: 8, fontSize: 11, color: '#888' }}>
              Sources: {r.sources.map((s) => s.title).join(', ')}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
