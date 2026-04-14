import React, { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { SolutionBuilder } from './SolutionBuilder';
import { ResearchTerminal } from './ResearchTerminal';
import { MeetingUI } from './MeetingUI';

type OverlayType = 'solution' | 'research' | 'meeting' | null;

function ReactOverlay() {
  const [activeOverlay, setActiveOverlay] = useState<OverlayType>(null);
  const [meetingData, setMeetingData] = useState<{ missionId: string; proposalSummary: string } | null>(null);

  useEffect(() => {
    const handleOpen = (e: CustomEvent) => setActiveOverlay(e.detail.type);
    const handleClose = () => setActiveOverlay(null);
    const handleMeeting = (e: CustomEvent) => {
      setMeetingData(e.detail);
      setActiveOverlay('meeting');
    };

    window.addEventListener('overlay:open', handleOpen as EventListener);
    window.addEventListener('overlay:close', handleClose);
    window.addEventListener('overlay:meeting', handleMeeting as EventListener);

    return () => {
      window.removeEventListener('overlay:open', handleOpen as EventListener);
      window.removeEventListener('overlay:close', handleClose);
      window.removeEventListener('overlay:meeting', handleMeeting as EventListener);
    };
  }, []);

  // ESC key to close overlay
  useEffect(() => {
    if (!activeOverlay) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        window.dispatchEvent(new Event('overlay:close'));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeOverlay]);

  if (!activeOverlay) return null;

  return (
    <div
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        background: 'rgba(0,0,0,0.7)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      {activeOverlay === 'solution' && (
        <SolutionBuilder onClose={() => window.dispatchEvent(new Event('overlay:close'))} />
      )}
      {activeOverlay === 'research' && (
        <ResearchTerminal onClose={() => window.dispatchEvent(new Event('overlay:close'))} />
      )}
      {activeOverlay === 'meeting' && meetingData && (
        <MeetingUI
          missionId={meetingData.missionId}
          proposalSummary={meetingData.proposalSummary}
          onClose={() => window.dispatchEvent(new Event('overlay:close'))}
        />
      )}
    </div>
  );
}

export function mountReactOverlay() {
  const container = document.getElementById('react-overlay');
  if (container) {
    createRoot(container).render(<ReactOverlay />);
  }
}
