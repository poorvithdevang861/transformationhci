import React, { useState, useEffect } from 'react';
import { ExperimentSession } from '../../core/storage/types';
import { formatSessionResultsTxt } from '../../core/storage/results-formatter';
import { downloadBlob } from '../../core/storage/api-client';
import { Icon } from '../../components/common/Icon';

interface SessionsTableProps {
  sessions: ExperimentSession[];
  onInspectSession: (session: ExperimentSession) => void;
  onDeleteSessions: (ids: string[]) => void;
  onDeleteAll: () => void;
}

export const SessionsTable: React.FC<SessionsTableProps> = ({
  sessions,
  onInspectSession,
  onDeleteSessions,
  onDeleteAll
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    const valid = new Set(sessions.map((s) => s.id));
    setSelectedIds((prev) => prev.filter((id) => valid.has(id)));
  }, [sessions]);

  // Sort sessions descending by creation time (newest at the top)
  const sortedSessions = [...sessions].sort((a, b) => {
    const timeA = new Date(a.createdAt || 0).getTime();
    const timeB = new Date(b.createdAt || 0).getTime();
    return timeB - timeA;
  });

  const allSelected = sortedSessions.length > 0 && selectedIds.length === sortedSessions.length;

  const toggleAll = () => {
    if (allSelected) setSelectedIds([]);
    else setSelectedIds(sortedSessions.map((s) => s.id));
  };

  const toggleOne = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <div className="panel" style={{ marginTop: '16px' }}>
      <div className="edge" style={{ marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
        <div>
          <div className="eyebrow">Participants</div>
          <h2 className="ptitle">Recorded Sessions</h2>
        </div>
        {sessions.length > 0 && selectedIds.length > 0 && (
          <button
            type="button"
            className="ibtn tb danger"
            onClick={() => {
              onDeleteSessions(selectedIds);
              setSelectedIds([]);
            }}
            style={{ height: '32px', borderRadius: '8px', padding: '0 12px' }}
          >
            <Icon name="i-trash" size="sm" />
            <span>Delete Selected ({selectedIds.length})</span>
          </button>
        )}
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--line)', textAlign: 'left', color: 'var(--faint)' }}>
              <th style={{ padding: '8px', width: '32px' }}>
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={toggleAll}
                  aria-label="Select all sessions"
                  style={{ cursor: 'pointer' }}
                />
              </th>
              <th style={{ padding: '8px' }}>Participant ID</th>
              <th style={{ padding: '8px' }}>Mode</th>
              <th style={{ padding: '8px' }}>Progress</th>
              <th style={{ padding: '8px' }}>Accuracy</th>
              <th style={{ padding: '8px' }}>Mean Time</th>
              <th style={{ padding: '8px' }}>Effort (1–7)</th>
              <th style={{ padding: '8px' }}>TLX (1–7)</th>
              <th style={{ padding: '8px' }}>Agency (1–7)</th>
              <th style={{ padding: '8px' }}>SUS (1–7)</th>
              <th style={{ padding: '8px' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {sortedSessions.length === 0 ? (
              <tr>
                <td colSpan={11} style={{ padding: '24px', textAlign: 'center', color: 'var(--faint)' }}>
                  No sessions recorded yet on this machine.
                </td>
              </tr>
            ) : (
              sortedSessions.map((s) => {
                const trials = s.trials || [];
                const correct = trials.filter((t) => t.correct).length;
                const acc = trials.length > 0 ? `${((correct / trials.length) * 100).toFixed(0)}%` : '–';
                const meanTime = trials.length > 0 ? `${(trials.reduce((acc, t) => acc + t.timeMs, 0) / trials.length / 1000).toFixed(1)}s` : '–';

                const meanMap = (m?: Record<string, number>) => {
                  if (!m || typeof m !== 'object') return null;
                  const vals = Object.values(m).map(Number).filter((v) => Number.isFinite(v));
                  return vals.length > 0 ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
                };
                const meanByCond = (byCond?: Partial<Record<string, Record<string, number>>>) => {
                  if (!byCond || typeof byCond !== 'object') return null;
                  const condMeans = Object.values(byCond).map(meanMap).filter((v): v is number => v !== null);
                  return condMeans.length > 0 ? condMeans.reduce((a, b) => a + b, 0) / condMeans.length : null;
                };

                const survey = s.survey || {};
                const effortByCond = survey.mentalEffortByCondition
                  ? Object.values(survey.mentalEffortByCondition).map(Number).filter((v) => Number.isFinite(v))
                  : [];
                const effortNum = survey.mentalEffort != null
                  ? Number(survey.mentalEffort)
                  : effortByCond.length > 0
                  ? effortByCond.reduce((a, b) => a + b, 0) / effortByCond.length
                  : null;
                const effort = effortNum !== null && Number.isFinite(effortNum) ? effortNum.toFixed(1) : '–';

                const tlxNum = meanMap(survey.tlx) ?? meanByCond(survey.tlxByCondition);
                const tlx = tlxNum !== null ? tlxNum.toFixed(1) : '–';

                const agencyNum = meanMap(survey.agency) ?? meanByCond(survey.agencyByCondition);
                const agency = agencyNum !== null ? agencyNum.toFixed(1) : '–';

                const susNum = meanMap(survey.sus) ?? meanByCond(survey.susByCondition);
                const sus = susNum !== null ? susNum.toFixed(1) : '–';

                const totalTrialsExpected = s.curatedProblems?.length || (s.mode === 'curated' ? 15 : 10);
                const isChecked = selectedIds.includes(s.id);

                return (
                  <tr key={s.id} style={{ borderBottom: '1px solid var(--line)', background: isChecked ? 'var(--sunken)' : undefined }}>
                    <td style={{ padding: '8px' }}>
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleOne(s.id)}
                        aria-label={`Select session ${s.id}`}
                        style={{ cursor: 'pointer' }}
                      />
                    </td>
                    <td style={{ padding: '8px', fontWeight: 600, fontFamily: 'var(--f-mono)' }}>{s.id}</td>
                    <td style={{ padding: '8px', textTransform: 'capitalize' }}>
                      {s.mode === 'curated' ? 'Curated (5A/5S/5M)' : s.mode}
                    </td>
                    <td style={{ padding: '8px' }}>{trials.length} / {totalTrialsExpected}</td>
                    <td style={{ padding: '8px', color: 'var(--accent)' }}>{acc}</td>
                    <td style={{ padding: '8px' }}>{meanTime}</td>
                    <td style={{ padding: '8px' }}>{effort}</td>
                    <td style={{ padding: '8px' }}>{tlx}</td>
                    <td style={{ padding: '8px' }}>{agency}</td>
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
                          title="Inspect gaze heatmap and questions"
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
