import React from 'react';
import { ExperimentSession } from '../../core/storage/types';
import { formatSessionResultsTxt } from '../../core/storage/results-formatter';
import { downloadBlob } from '../../core/storage/api-client';
import { Icon } from '../../components/common/Icon';

interface SessionsTableProps {
  sessions: ExperimentSession[];
  onInspectSession: (session: ExperimentSession) => void;
  onDeleteAll: () => void;
}

export const SessionsTable: React.FC<SessionsTableProps> = ({
  sessions,
  onInspectSession,
  onDeleteAll
}) => {
  // Sort sessions descending by creation time (newest at the top)
  const sortedSessions = [...sessions].sort((a, b) => {
    const timeA = new Date(a.createdAt || 0).getTime();
    const timeB = new Date(b.createdAt || 0).getTime();
    return timeB - timeA;
  });

  return (
    <div className="panel" style={{ marginTop: '16px' }}>
      <div className="edge" style={{ marginBottom: '12px' }}>
        <div>
          <div className="eyebrow">Participants</div>
          <h2 className="ptitle">Recorded Sessions</h2>
        </div>
        {sessions.length > 0 && (
          <button
            type="button"
            className="ibtn tb danger"
            onClick={onDeleteAll}
            style={{ height: '32px', borderRadius: '8px', padding: '0 12px' }}
          >
            <Icon name="i-trash" size="sm" />
            <span>Delete All</span>
          </button>
        )}
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--line)', textAlign: 'left', color: 'var(--faint)' }}>
              <th style={{ padding: '8px' }}>Participant ID</th>
              <th style={{ padding: '8px' }}>Mode</th>
              <th style={{ padding: '8px' }}>Progress</th>
              <th style={{ padding: '8px' }}>Accuracy</th>
              <th style={{ padding: '8px' }}>Mean Time</th>
              <th style={{ padding: '8px' }}>Workload (TLX 1–7)</th>
              <th style={{ padding: '8px' }}>Usability (SUS 1–7)</th>
              <th style={{ padding: '8px' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {sortedSessions.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ padding: '24px', textAlign: 'center', color: 'var(--faint)' }}>
                  No sessions recorded yet on this machine.
                </td>
              </tr>
            ) : (
              sortedSessions.map((s) => {
                const trials = s.trials || [];
                const correct = trials.filter((t) => t.correct).length;
                const acc = trials.length > 0 ? `${((correct / trials.length) * 100).toFixed(0)}%` : '–';
                const meanTime = trials.length > 0 ? `${(trials.reduce((acc, t) => acc + t.timeMs, 0) / trials.length / 1000).toFixed(1)}s` : '–';
                const tlxVals = s.survey.tlx ? Object.values(s.survey.tlx) : [];
                const tlx = tlxVals.length > 0 ? (tlxVals.reduce((a, b) => a + b, 0) / tlxVals.length).toFixed(1) : '–';
                const susVals = s.survey.sus ? Object.values(s.survey.sus) : [];
                const sus = susVals.length > 0 ? (susVals.reduce((a, b) => a + b, 0) / susVals.length).toFixed(1) : '–';

                const totalTrialsExpected = s.curatedProblems?.length || (s.mode === 'curated' ? 15 : 10);
                return (
                  <tr key={s.id} style={{ borderBottom: '1px solid var(--line)' }}>
                    <td style={{ padding: '8px', fontWeight: 600, fontFamily: 'var(--f-mono)' }}>{s.id}</td>
                    <td style={{ padding: '8px', textTransform: 'capitalize' }}>
                      {s.mode === 'curated' ? 'Curated (5A/5S/5M)' : s.mode}
                    </td>
                    <td style={{ padding: '8px' }}>{trials.length} / {totalTrialsExpected}</td>
                    <td style={{ padding: '8px', color: 'var(--accent)' }}>{acc}</td>
                    <td style={{ padding: '8px' }}>{meanTime}</td>
                    <td style={{ padding: '8px' }}>{tlx}</td>
                    <td style={{ padding: '8px' }}>{sus}</td>
                    <td style={{ padding: '8px' }}>
                      <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                        {s.driveFolderUrl && (
                          <a
                            href={s.driveFolderUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="ibtn tb"
                            style={{ height: '30px', fontSize: '0.78rem', padding: '0 10px', textDecoration: 'none' }}
                            title="Open participant folder in Google Drive"
                          >
                            <Icon name="i-arrow" size="sm" />
                            <span>Drive</span>
                          </a>
                        )}
                        <button
                          type="button"
                          className="ibtn tb"
                          onClick={() => onInspectSession(s)}
                          style={{ height: '30px', fontSize: '0.78rem', padding: '0 10px' }}
                          title="Inspect gaze heatmap and trials"
                        >
                          <Icon name="i-eye" size="sm" />
                          <span>Heatmap</span>
                        </button>
                        <button
                          type="button"
                          className="ibtn tb"
                          onClick={() => {
                            const txt = formatSessionResultsTxt(s);
                            downloadBlob(txt, `results_${s.id}_${Date.now()}.txt`, 'text/plain;charset=utf-8');
                          }}
                          style={{ height: '30px', fontSize: '0.78rem', padding: '0 10px' }}
                          title="Download participant results.txt"
                        >
                          <Icon name="i-file-text" size="sm" />
                          <span>TXT</span>
                        </button>
                        <button
                          type="button"
                          className="ibtn tb"
                          onClick={() => {
                            downloadBlob(JSON.stringify(s, null, 2), `session_${s.id}_${Date.now()}.json`, 'application/json');
                          }}
                          style={{ height: '30px', fontSize: '0.78rem', padding: '0 10px' }}
                          title="Download participant session JSON"
                        >
                          <Icon name="i-code" size="sm" />
                          <span>JSON</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
