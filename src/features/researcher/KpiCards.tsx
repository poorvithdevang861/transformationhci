import React from 'react';
import { ExperimentSession } from '../../core/storage/types';
import { Icon } from '../../components/common/Icon';

interface KpiCardsProps {
  sessions: ExperimentSession[];
}

export const KpiCards: React.FC<KpiCardsProps> = ({ sessions }) => {
  const total = sessions.length;
  const completed = sessions.filter((s) => s.completedAt).length;

  let totalTrials = 0;
  let correctTrials = 0;
  let totalTimeMs = 0;

  sessions.forEach((s) => {
    (s.trials || []).forEach((t) => {
      totalTrials++;
      if (t.correct) correctTrials++;
      totalTimeMs += t.timeMs || 0;
    });
  });

  const accPct = totalTrials > 0 ? ((correctTrials / totalTrials) * 100).toFixed(1) + '%' : '–';
  const meanTimeS = totalTrials > 0 ? (totalTimeMs / totalTrials / 1000).toFixed(1) + 's' : '–';

  const cards = [
    {
      label: 'Total Sessions',
      value: total,
      sub: total === 1 ? '1 participant run' : `${total} participant runs`,
      icon: 'i-user' as const,
      accent: '#3b82f6',
      bg: 'linear-gradient(135deg, rgba(59, 130, 246, 0.14) 0%, rgba(59, 130, 246, 0.03) 100%)',
      border: 'rgba(59, 130, 246, 0.28)',
    },
    {
      label: 'Completed',
      value: completed,
      sub: total > 0 ? `${Math.round((completed / total) * 100)}% completion rate` : 'No sessions yet',
      icon: 'i-check' as const,
      accent: '#22c55e',
      bg: 'linear-gradient(135deg, rgba(34, 197, 94, 0.14) 0%, rgba(34, 197, 94, 0.03) 100%)',
      border: 'rgba(34, 197, 94, 0.28)',
    },
    {
      label: 'Overall Accuracy',
      value: accPct,
      sub: totalTrials > 0 ? `${correctTrials} of ${totalTrials} questions correct` : 'No questions yet',
      icon: 'i-target' as const,
      accent: '#a855f7',
      bg: 'linear-gradient(135deg, rgba(168, 85, 247, 0.14) 0%, rgba(168, 85, 247, 0.03) 100%)',
      border: 'rgba(168, 85, 247, 0.28)',
    },
    {
      label: 'Mean Solving Time',
      value: meanTimeS,
      sub: totalTrials > 0 ? `Across ${totalTrials} questions` : 'No timing data',
      icon: 'i-timer' as const,
      accent: '#f59e0b',
      bg: 'linear-gradient(135deg, rgba(245, 158, 11, 0.14) 0%, rgba(245, 158, 11, 0.03) 100%)',
      border: 'rgba(245, 158, 11, 0.28)',
    },
  ];

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '12px', margin: '14px 0' }}>
      {cards.map((c) => (
        <div
          key={c.label}
          className="panel"
          style={{
            padding: '16px 18px',
            background: c.bg,
            border: `1px solid ${c.border}`,
            borderRadius: '14px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
            <span className="eyebrow" style={{ margin: 0, color: 'var(--muted)' }}>
              {c.label}
            </span>
            <Icon name={c.icon} size="sm" style={{ color: c.accent, flexShrink: 0 }} />
          </div>
          <div
            style={{
              fontSize: '1.75rem',
              fontWeight: 700,
              fontFamily: 'var(--f-display)',
              fontVariantNumeric: 'tabular-nums',
              lineHeight: 1.1,
              color: 'var(--ink)',
            }}
          >
            {c.value}
          </div>
          <div style={{ fontSize: '0.76rem', color: 'var(--muted)' }}>{c.sub}</div>
        </div>
      ))}
    </div>
  );
};
