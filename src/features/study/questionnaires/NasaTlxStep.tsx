import React, { useState } from 'react';
import { Icon } from '../../../components/common/Icon';
import { ProblemCondition } from '../../../core/storage/types';
import { CONDITION_CARDS } from './condition-cards';

const TLX_DIMENSIONS = [
  { key: 'mental', name: 'Mental Demand', desc: 'How mentally demanding was the task?' },
  { key: 'physical', name: 'Physical Demand', desc: 'How physically demanding was the task?' },
  { key: 'temporal', name: 'Temporal Demand', desc: 'How hurried or rushed was the pace?' },
  { key: 'performance', name: 'Performance', desc: 'How successful were you in accomplishing the task?' },
  { key: 'effort', name: 'Effort', desc: 'How hard did you have to work?' },
  { key: 'frustration', name: 'Frustration', desc: 'How insecure, discouraged, or irritated did you feel?' }
];

const DEFAULT_TLX: Record<string, number> = {
  mental: 50,
  physical: 20,
  temporal: 40,
  performance: 70,
  effort: 50,
  frustration: 25
};

interface NasaTlxStepProps {
  onComplete: (ratingsByCondition: Record<ProblemCondition, Record<string, number>>) => void;
  onBack?: () => void;
}

export const NasaTlxStep: React.FC<NasaTlxStepProps> = ({ onComplete, onBack }) => {
  const [values, setValues] = useState<Record<ProblemCondition, Record<string, number>>>({
    static: { ...DEFAULT_TLX },
    animated: { ...DEFAULT_TLX },
    mixed: { ...DEFAULT_TLX }
  });

  const handleSliderChange = (cond: ProblemCondition, dimKey: string, val: number) => {
    setValues((prev) => ({
      ...prev,
      [cond]: {
        ...prev[cond],
        [dimKey]: val
      }
    }));
  };

  return (
    <div style={{ maxWidth: '1160px', margin: '16px auto', width: '100%' }}>
      <div
        className="panel"
        style={{
          borderRadius: '18px',
          padding: '20px 22px',
          boxShadow: 'none',
          border: '1px solid var(--line)',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px'
        }}
      >
        <div>
          <div className="eyebrow">Task workload</div>
          <h2 className="ptitle" style={{ fontSize: '1.3rem', margin: '4px 0 0' }}>
            NASA-TLX Assessment (0–100)
          </h2>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '12px'
          }}
        >
          {CONDITION_CARDS.map((card) => {
            const condValues = values[card.id];
            const meanScore = (
              Object.values(condValues).reduce((a, b) => a + b, 0) / TLX_DIMENSIONS.length
            ).toFixed(0);

            return (
              <div
                key={card.id}
                style={{
                  minWidth: 0,
                  background: 'var(--sunken)',
                  border: '1px solid var(--line)',
                  borderRadius: '14px',
                  padding: '14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px'
                }}
              >
                <div className="edge" style={{ borderBottom: '1px solid var(--line)', paddingBottom: '8px' }}>
                  <div className="l" style={{ gap: '8px', alignItems: 'center' }}>
                    <span
                      style={{
                        width: '28px',
                        height: '28px',
                        borderRadius: '8px',
                        background: 'var(--raised)',
                        border: '1px solid var(--line)',
                        display: 'grid',
                        placeItems: 'center',
                        color: card.accentColor,
                        flexShrink: 0
                      }}
                    >
                      <Icon name={card.icon} size="sm" />
                    </span>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.92rem', color: 'var(--ink)' }}>{card.title}</div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>{card.subtitle}</div>
                    </div>
                  </div>
                  <span className="meta" style={{ fontFamily: 'var(--f-mono)', fontSize: '0.74rem', color: card.accentColor }}>
                    Mean: {meanScore}
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {TLX_DIMENSIONS.map((dim) => (
                    <div
                      key={dim.key}
                      style={{
                        background: 'var(--panel)',
                        border: '1px solid var(--line)',
                        padding: '8px 10px',
                        borderRadius: '9px'
                      }}
                    >
                      <div className="edge" style={{ marginBottom: '4px' }}>
                        <span style={{ fontWeight: 600, fontSize: '0.8rem' }}>{dim.name}</span>
                        <span className="meta" style={{ fontFamily: 'var(--f-mono)', fontSize: '0.74rem' }}>
                          {condValues[dim.key]} / 100
                        </span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={condValues[dim.key]}
                        onChange={(e) => handleSliderChange(card.id, dim.key, +e.target.value)}
                        style={{ width: '100%', accentColor: card.accentColor, margin: 0 }}
                      />
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <div className="edge" style={{ borderTop: '1px solid var(--line)', paddingTop: '16px' }}>
          <div className="l">
            {onBack ? (
              <button
                type="button"
                className="ibtn tb"
                onClick={onBack}
                style={{
                  height: '40px',
                  padding: '0 14px',
                  borderRadius: '10px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <Icon name="i-arrow-left" size="sm" />
                <span>Back</span>
              </button>
            ) : (
              <div className="meta" style={{ fontSize: '0.82rem' }}>
                6 workload dimensions per category
              </div>
            )}
          </div>
          <div className="r">
            <button
              type="button"
              className="ibtn primary"
              onClick={() => onComplete(values)}
              style={{
                height: '40px',
                padding: '0 18px',
                borderRadius: '10px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              <span>Continue</span>
              <Icon name="i-arrow" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
