import React, { useState, useEffect, useRef } from 'react';
import { api } from '../services/api';

interface MeetingProps {
  missionId: string;
  proposalSummary: string;
  onClose: () => void;
}

interface Turn {
  role: 'client' | 'player';
  message: string;
}

export function MeetingUI({ missionId, proposalSummary, onClose }: MeetingProps) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [satisfaction, setSatisfaction] = useState(50); // 0-100
  const bottomRef = useRef<HTMLDivElement>(null);

  // Auto-start meeting on mount
  useEffect(() => {
    api.startMeeting(missionId, proposalSummary)
      .then(res => {
        setTurns([{ role: 'client', message: res.message }]);
        setLoading(false);
      })
      .catch(() => {
        setTurns([{ role: 'client', message: 'Failed to connect. Is the server running?' }]);
        setLoading(false);
      });
  }, []);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [turns, loading]);

  const handleSend = async () => {
    if (!input.trim() || loading) return;
    const playerMsg = input.trim();
    setInput('');
    setTurns(prev => [...prev, { role: 'player', message: playerMsg }]);
    setLoading(true);

    try {
      const res = await api.meetingRespond(missionId, playerMsg);
      setTurns(prev => [...prev, { role: 'client', message: res.message }]);
      // Slightly increase satisfaction for each successful exchange
      setSatisfaction(prev => Math.min(100, prev + 5));
    } catch {
      setTurns(prev => [...prev, { role: 'client', message: 'Connection error.' }]);
    }
    setLoading(false);
  };

  const satisfactionColor =
    satisfaction >= 70 ? '#44cc88' : satisfaction >= 40 ? '#cccc44' : '#cc4444';

  return (
    <div
      style={{
        width: 700,
        height: '80vh',
        background: '#1a1a2e',
        color: '#ddd',
        padding: 24,
        borderRadius: 8,
        display: 'flex',
        flexDirection: 'column',
        border: '1px solid #333',
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <h2 style={{ margin: 0, color: '#ff8844', fontSize: 20 }}>Client Meeting</h2>
        <button
          onClick={onClose}
          style={{ background: 'none', border: 'none', color: '#888', fontSize: 20, cursor: 'pointer' }}
        >
          ✕
        </button>
      </div>

      {/* Satisfaction bar */}
      <div style={{ marginBottom: 12 }}>
        <div style={{ fontSize: 11, color: '#888', marginBottom: 4, textTransform: 'uppercase', letterSpacing: 1 }}>
          Client Satisfaction
        </div>
        <div style={{ width: '100%', height: 8, background: '#333', borderRadius: 4, overflow: 'hidden' }}>
          <div
            style={{
              width: `${satisfaction}%`,
              height: '100%',
              borderRadius: 4,
              background: satisfactionColor,
              transition: 'width 0.3s, background 0.3s',
            }}
          />
        </div>
      </div>

      {/* Chat area */}
      <div style={{ flex: 1, overflowY: 'auto', marginBottom: 12, padding: '8px 4px' }}>
        {turns.map((turn, i) => (
          <div
            key={i}
            style={{
              display: 'flex',
              justifyContent: turn.role === 'client' ? 'flex-start' : 'flex-end',
              marginBottom: 12,
              alignItems: 'flex-start',
            }}
          >
            {turn.role === 'client' && (
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: '50%',
                  background: '#ff8844',
                  marginRight: 8,
                  flexShrink: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 14,
                  fontWeight: 'bold',
                  color: '#fff',
                }}
              >
                C
              </div>
            )}
            <div
              style={{
                maxWidth: '70%',
                padding: '8px 12px',
                borderRadius: 8,
                background: turn.role === 'client' ? '#222244' : '#224422',
                fontSize: 13,
                lineHeight: 1.5,
              }}
            >
              {turn.message}
            </div>
            {turn.role === 'player' && (
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: '50%',
                  background: '#ffcc00',
                  marginLeft: 8,
                  flexShrink: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 14,
                  fontWeight: 'bold',
                  color: '#000',
                }}
              >
                P
              </div>
            )}
          </div>
        ))}
        {loading && (
          <div style={{ color: '#888', fontStyle: 'italic', fontSize: 13, paddingLeft: 4 }}>
            Client is thinking...
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* End Meeting button after enough turns */}
      {turns.length >= 4 && !loading && (
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 12 }}>
          <button
            onClick={() => {
              window.dispatchEvent(new Event('meeting:complete'));
              onClose();
            }}
            style={{
              padding: '8px 20px',
              background: '#44cc88',
              border: 'none',
              borderRadius: 4,
              color: '#fff',
              cursor: 'pointer',
              fontSize: 13,
              fontWeight: 'bold',
            }}
          >
            End Meeting & Get Score
          </button>
        </div>
      )}

      {/* Input */}
      <div style={{ display: 'flex', gap: 8 }}>
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleSend()}
          placeholder="Type your response..."
          disabled={loading}
          style={{
            flex: 1,
            padding: '8px 12px',
            background: '#111122',
            border: '1px solid #444',
            borderRadius: 4,
            color: '#ddd',
            fontSize: 13,
            outline: 'none',
            opacity: loading ? 0.6 : 1,
          }}
        />
        <button
          onClick={handleSend}
          disabled={loading}
          style={{
            padding: '8px 16px',
            background: '#ff8844',
            border: 'none',
            borderRadius: 4,
            color: '#fff',
            cursor: loading ? 'not-allowed' : 'pointer',
            fontSize: 13,
            opacity: loading ? 0.6 : 1,
          }}
        >
          Send
        </button>
      </div>
    </div>
  );
}
