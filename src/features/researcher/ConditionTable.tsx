import React from 'react';
import { ExperimentSession, ProblemCondition } from '../../core/storage/types';

interface ConditionTableProps {
  sessions: ExperimentSession[];
}

export const ConditionTable: React.FC<ConditionTableProps> = ({ sessions }) => {
  const stats: Record<
    ProblemCondition,
    {
      trials: number;
      correct: number;
      timeMs: number;
      hints: number;
      effortSum: number;
      effortN: number;
      tlxSum: number;
      tlxN: number;
      agencySum: number;
      agencyN: number;
      susSum: number;
      susN: number;
    }
  > = {
    static: { trials: 0, correct: 0, timeMs: 0, hints: 0, effortSum: 0, effortN: 0, tlxSum: 0, tlxN: 0, agencySum: 0, agencyN: 0, susSum: 0, susN: 0 },
    animated: { trials: 0, correct: 0, timeMs: 0, hints: 0, effortSum: 0, effortN: 0, tlxSum: 0, tlxN: 0, agencySum: 0, agencyN: 0, susSum: 0, susN: 0 },
    mixed: { trials: 0, correct: 0, timeMs: 0, hints: 0, effortSum: 0, effortN: 0, tlxSum: 0, tlxN: 0, agencySum: 0, agencyN: 0, susSum: 0, susN: 0 }
  };

  sessions.forEach((s) => {
    const survey = s.survey || {};
    const totalExpected = s.curatedProblems?.length || (s.mode === 'curated' ? 15 : 10);
    const isDone = Boolean(
      s.completedAt ||
      ((s.trials || []).length >= totalExpected && survey.susByCondition && survey.agencyByCondition && survey.tlxByCondition)
    );
    if (!isDone) return;

    (s.trials || []).forEach((t) => {
      const cond: ProblemCondition =
        t.condition === 'animated' ? 'animated' : t.condition === 'mixed' ? 'mixed' : 'static';
      if (stats[cond]) {
        stats[cond].trials++;
        if (t.correct) stats[cond].correct++;
        stats[cond].timeMs += t.timeMs || 0;
        stats[cond].hints += t.hintsUsed || 0;
      }
    });

    const conds: ProblemCondition[] = ['static', 'animated', 'mixed'];
    conds.forEach((cond) => {
      const effortVal = s.survey?.mentalEffortByCondition?.[cond];
      if (effortVal !== undefined) {
        stats[cond].effortSum += effortVal;
        stats[cond].effortN++;
      }

      const tlxMap = s.survey?.tlxByCondition?.[cond];
      if (tlxMap) {
        const vals = Object.values(tlxMap);
        if (vals.length > 0) {
          stats[cond].tlxSum += vals.reduce((a, b) => a + b, 0) / vals.length;
          stats[cond].tlxN++;
        }
      }

      const agencyMap = s.survey?.agencyByCondition?.[cond];
      if (agencyMap) {
        const vals = Object.values(agencyMap);
        if (vals.length > 0) {
          stats[cond].agencySum += vals.reduce((a, b) => a + b, 0) / vals.length;
          stats[cond].agencyN++;
        }
      }

      const susMap = s.survey?.susByCondition?.[cond];
      if (susMap) {
        const vals = Object.values(susMap);
        if (vals.length > 0) {
          stats[cond].susSum += vals.reduce((a, b) => a + b, 0) / vals.length;
          stats[cond].susN++;
        }
      }
    });
  });

  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.83rem' }}>
        <thead>
          <tr style={{ borderBottom: '1px solid var(--line)', textAlign: 'left', color: 'var(--faint)' }}>
            <th style={{ padding: '8px' }}>Condition</th>
            <th style={{ padding: '8px' }}>Questions</th>
            <th style={{ padding: '8px' }}>Accuracy</th>
            <th style={{ padding: '8px' }}>Mean Time</th>
            <th style={{ padding: '8px' }}>Mean Hints</th>
            <th style={{ padding: '8px' }}>Effort (1–7)</th>
            <th style={{ padding: '8px' }}>TLX (1–7)</th>
            <th style={{ padding: '8px' }}>Agency (1–7)</th>
            <th style={{ padding: '8px' }}>SUS (1–7)</th>
          </tr>
        </thead>
        <tbody>
          {(['static', 'animated', 'mixed'] as const).map((cond) => {
            const row = stats[cond];
            const acc = row.trials > 0 ? ((row.correct / row.trials) * 100).toFixed(1) + '%' : '–';
            const meanTime = row.trials > 0 ? (row.timeMs / row.trials / 1000).toFixed(2) + 's' : '–';
            const meanHints = row.trials > 0 ? (row.hints / row.trials).toFixed(2) : '–';
            const meanEffort = row.effortN > 0 ? (row.effortSum / row.effortN).toFixed(1) : '–';
            const meanTlx = row.tlxN > 0 ? (row.tlxSum / row.tlxN).toFixed(1) : '–';
            const meanAgency = row.agencyN > 0 ? (row.agencySum / row.agencyN).toFixed(1) : '–';
            const meanSus = row.susN > 0 ? (row.susSum / row.susN).toFixed(1) : '–';

            return (
              <tr key={cond} style={{ borderBottom: '1px solid var(--line)' }}>
                <td style={{ padding: '8px', fontWeight: 600, textTransform: 'capitalize' }}>{cond} Hints</td>
                <td style={{ padding: '8px' }}>{row.trials}</td>
                <td style={{ padding: '8px', color: 'var(--accent)' }}>{acc}</td>
                <td style={{ padding: '8px' }}>{meanTime}</td>
                <td style={{ padding: '8px' }}>{meanHints}</td>
                <td style={{ padding: '8px' }}>{meanEffort}</td>
                <td style={{ padding: '8px' }}>{meanTlx}</td>
                <td style={{ padding: '8px' }}>{meanAgency}</td>
                <td style={{ padding: '8px' }}>{meanSus}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
