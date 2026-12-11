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
      <div style={{ maxWidth: '1200px', margin: '0 auto', width: '100%', paddingBottom: '32px' }}>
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
    <div style={{ maxWidth: '1200px', margin: '0 auto', width: '100%', paddingBottom: '32px' }}>
      <div style={{ marginBottom: '14px' }}>
        <div className="eyebrow">Experiment Control</div>
        <h1 style={{ margin: 0 }}>Researcher Dashboard</h1>
      </div>

      <KpiCards sessions={sessions} />

      <div className="panel" style={{ marginTop: '16px' }}>
        <div className="eyebrow">Analysis</div>
        <h2 className="ptitle" style={{ marginBottom: '12px' }}>Performance by Hint Condition</h2>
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
