import React, { useState, useEffect } from 'react';
import { ExperimentSession } from '../../core/storage/types';
import { LocalStore } from '../../core/storage/local-store';
import { fetchSessionsFromServer } from '../../core/storage/api-client';
import { GazeJourneyTracker } from '../../core/gaze/journey-tracker';
import { SessionOverviewSection } from './SessionOverviewSection';
import { HintTimelineSection } from './HintTimelineSection';
import { GazeFlowSankeySection } from './GazeFlowSankeySection';
import { BoundaryOverlaySection } from './BoundaryOverlaySection';
import { HintEffectivenessSection } from './HintEffectivenessSection';
import { InteractiveSessionPlayer } from './InteractiveSessionPlayer';
import { Icon } from '../../components/common/Icon';
import { AppView } from '../../components/common/Header';

export type AnalyticsTab = 'overview' | 'timeline' | 'sankey' | 'overlay' | 'effectiveness' | 'player';

interface JourneyDashboardProps {
  onNavigate?: (view: AppView) => void;
}

export const JourneyDashboard: React.FC<JourneyDashboardProps> = () => {
  const [activeTab, setActiveTab] = useState<AnalyticsTab>('overview');
  const [sessions, setSessions] = useState<ExperimentSession[]>([]);

  // Common Selection state
  const [selectedSessionId, setSelectedSessionId] = useState<string>('');
  const [selectedPuzzleId, setSelectedPuzzleId] = useState<number | 'all'>('all');
  const [selectedHintId, setSelectedHintId] = useState<number | 'all'>('all');

  useEffect(() => {
    const localSessions = LocalStore.getSessions();
    if (localSessions.length > 0) {
      setSessions(localSessions);
      setSelectedSessionId(localSessions[0].id);
    } else {
      const demoSession = GazeJourneyTracker.generateSampleJourneySession();
      setSessions([demoSession]);
      setSelectedSessionId(demoSession.id);
    }

    fetchSessionsFromServer().then((srvSessions) => {
      if (srvSessions && srvSessions.length > 0) {
        setSessions(srvSessions);
        setSelectedSessionId(srvSessions[0].id);
      }
    });
  }, []);

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', width: '100%', padding: '8px 0 40px' }}>
      {/* Clean Section Tabs */}
      <div
        style={{
          display: 'flex',
          gap: '6px',
          background: 'var(--sunken)',
          padding: '5px',
          borderRadius: '10px',
          border: '1px solid var(--line)',
          marginBottom: '16px',
          overflowX: 'auto'
        }}
      >
        {[
          { id: 'overview', icon: 'i-user', label: 'Overview' },
          { id: 'timeline', icon: 'i-timer', label: 'Hint Timeline' },
          { id: 'sankey', icon: 'i-layers', label: 'Transition Flow' },
          { id: 'overlay', icon: 'i-eye', label: 'Boundary & Heatmap' },
          { id: 'effectiveness', icon: 'i-bulb', label: 'Effectiveness' },
          { id: 'player', icon: 'i-play', label: 'Session Player' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`ibtn tb ${activeTab === tab.id ? 'primary' : ''}`}
            onClick={() => setActiveTab(tab.id as AnalyticsTab)}
            style={{ height: '34px', borderRadius: '7px', padding: '0 14px', fontSize: '0.82rem', whiteSpace: 'nowrap' }}
          >
            <Icon name={tab.icon as any} size="sm" />
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Tab Panels */}
      {activeTab === 'overview' && (
        <SessionOverviewSection sessions={sessions} isSampleData={false} />
      )}

      {activeTab === 'timeline' && (
        <HintTimelineSection
          sessions={sessions}
          selectedSessionId={selectedSessionId}
          selectedPuzzleId={selectedPuzzleId}
          selectedHintId={selectedHintId}
          onSelectSession={setSelectedSessionId}
          onSelectPuzzle={setSelectedPuzzleId}
          onSelectHint={setSelectedHintId}
        />
      )}

      {activeTab === 'sankey' && (
        <GazeFlowSankeySection sessions={sessions} />
      )}

      {activeTab === 'overlay' && (
        <BoundaryOverlaySection
          sessions={sessions}
          selectedSessionId={selectedSessionId}
          selectedPuzzleId={selectedPuzzleId}
          onSelectSession={setSelectedSessionId}
          onSelectPuzzle={setSelectedPuzzleId}
        />
      )}

      {activeTab === 'effectiveness' && (
        <HintEffectivenessSection sessions={sessions} />
      )}

      {activeTab === 'player' && (
        <InteractiveSessionPlayer
          sessions={sessions}
          selectedSessionId={selectedSessionId}
          selectedPuzzleId={selectedPuzzleId}
          onSelectSession={setSelectedSessionId}
          onSelectPuzzle={setSelectedPuzzleId}
        />
      )}
    </div>
  );
};
