import React, { useState, useEffect } from 'react';
import { ExperimentSession, StudyConfig, UploadedProblemSet } from '../../core/storage/types';
import { LocalStore } from '../../core/storage/local-store';
import { KpiCards } from './KpiCards';
import { ConditionTable } from './ConditionTable';
import { SessionsTable } from './SessionsTable';
import { HeatmapDialog } from './HeatmapDialog';
import { ProblemSetManager } from './ProblemSetManager';
import {
  fetchSessionsFromServer,
  fetchProblemSetsFromServer,
  saveProblemSetToServer,
  deleteProblemSetFromServer,
  fetchStudyConfigFromServer,
  saveStudyConfigToServer,
} from '../../core/storage/api-client';
import { AppView } from '../../components/common/Header';

interface ResearcherDashboardProps {
  onNavigate?: (view: AppView) => void;
  viewMode?: 'results' | 'problems';
}

export const ResearcherDashboard: React.FC<ResearcherDashboardProps> = ({ viewMode = 'results' }) => {
  const [sessions, setSessions] = useState<ExperimentSession[]>([]);
  const [config, setConfig] = useState<StudyConfig>(() => LocalStore.getConfig());
  const [problemSets, setProblemSets] = useState<UploadedProblemSet[]>(() => LocalStore.getProblemSets());
  const [inspectSession, setInspectSession] = useState<ExperimentSession | null>(null);

  useEffect(() => {
    setSessions(LocalStore.getSessions());
    fetchSessionsFromServer().then((serverSessions) => {
      if (serverSessions && serverSessions.length > 0) {
        serverSessions.forEach((s) => LocalStore.saveSession(s));
        setSessions(LocalStore.getSessions());
      }
    });
    fetchProblemSetsFromServer().then((serverSets) => {
      if (serverSets && serverSets.length > 0) {
        LocalStore.replaceProblemSets(serverSets);
        setProblemSets(LocalStore.getProblemSets());
      }
    });
    fetchStudyConfigFromServer().then((serverCfg) => {
      if (serverCfg) {
        const merged = { ...LocalStore.getConfig(), ...serverCfg };
        LocalStore.saveConfig(merged);
        setConfig(merged);
      }
    });
  }, []);

  const handleDeleteSessions = (ids: string[]) => {
    if (ids.length === 0) return;
    const msg = ids.length === 1
      ? `Delete session ${ids[0]}?`
      : `Delete ${ids.length} selected sessions?`;
    if (window.confirm(msg)) {
      LocalStore.deleteSessions(ids);
      setSessions(LocalStore.getSessions());
    }
  };

  const handleDeleteAll = () => {
    if (window.confirm('Delete all recorded sessions from this device?')) {
      LocalStore.clearAllSessions();
      setSessions([]);
    }
  };

  const handleSaveConfig = (newCfg: StudyConfig) => {
    LocalStore.saveConfig(newCfg);
    setConfig(newCfg);
    saveStudyConfigToServer(newCfg);
  };

  const handleSaveProblemSet = (set: UploadedProblemSet) => {
    LocalStore.saveProblemSet(set);
    setProblemSets(LocalStore.getProblemSets());
    saveProblemSetToServer(set);
  };

  const handleDeleteProblemSet = (id: string) => {
    LocalStore.deleteProblemSet(id);
    setProblemSets(LocalStore.getProblemSets());
    deleteProblemSetFromServer(id);
    if (config.activeProblemSetId === id) {
      handleSaveConfig({ ...config, activeProblemSetId: null });
    }
  };

  const handleActivateProblemSet = (id: string | null) => {
    handleSaveConfig({ ...config, activeProblemSetId: id });
  };

  if (viewMode === 'problems') {
    return (
      <div style={{ maxWidth: 'min(1680px, 96vw)', margin: '0 auto', width: '100%', paddingBottom: '8px' }}>
        <ProblemSetManager
          problemSets={problemSets}
          activeProblemSetId={config.activeProblemSetId}
          onSaveProblemSet={handleSaveProblemSet}
          onDeleteProblemSet={handleDeleteProblemSet}
          onActivateProblemSet={handleActivateProblemSet}
        />
      </div>
    );
  }

  return (
    <div
      style={{
        maxWidth: 'min(1680px, 96vw)',
        margin: '0 auto',
        width: '100%',
        height: 'calc(100dvh - 76px)',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        overflow: 'hidden',
      }}
    >
      <KpiCards sessions={sessions} />

      <div className="panel" style={{ padding: '12px 16px', flexShrink: 0, gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px' }}>
          <span className="eyebrow" style={{ margin: 0 }}>Analysis</span>
          <h2 className="ptitle" style={{ margin: 0, fontSize: '1rem' }}>Performance by Hint Condition</h2>
        </div>
        <ConditionTable sessions={sessions} />
      </div>

      <SessionsTable
        sessions={sessions}
        onInspectSession={setInspectSession}
        onDeleteSessions={handleDeleteSessions}
        onDeleteAll={handleDeleteAll}
      />

      <HeatmapDialog session={inspectSession} onClose={() => setInspectSession(null)} />
    </div>
  );
};
