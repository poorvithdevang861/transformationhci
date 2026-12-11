import React, { useState } from 'react';
import { Icon } from '../../../components/common/Icon';
import { ProblemCondition } from '../../../core/storage/types';
import { CONDITION_CARDS } from './condition-cards';

const TLX_DIMENSIONS = [
  { key: 'mental', name: 'Mental Demand', desc: 'The task was mentally demanding.' },
  { key: 'physical', name: 'Physical Demand', desc: 'The task was physically demanding.' },
  { key: 'temporal', name: 'Temporal Demand', desc: 'The pace of the task felt hurried or rushed.' },
  { key: 'performance', name: 'Performance', desc: 'I felt successful in accomplishing the task.' },
  { key: 'effort', name: 'Effort', desc: 'I had to work hard to accomplish my level of performance.' },
  { key: 'frustration', name: 'Frustration', desc: 'I felt insecure, discouraged, or irritated during the task.' }
];

interface NasaTlxStepProps {
  onComplete: (ratingsByCondition: Record<ProblemCondition, Record<string, number>>) => void;
  onBack?: () => void;
}

export const NasaTlxStep: React.FC<NasaTlxStepProps> = ({ onComplete, onBack }) => {
  const [values, setValues] = useState<Record<ProblemCondition, Record<string, number>>>({
    static: {},
    animated: {},
    mixed: {}
  });

  const handleSelect = (cond: ProblemCondition, dimKey: string, val: number) => {
    setValues((prev) => ({
      ...prev,
      [cond]: {
        ...prev[cond],
        [dimKey]: val
      }
    }));
  };

  const isCardComplete = (cond: ProblemCondition) =>
    TLX_DIMENSIONS.every((d) => values[cond][d.key] !== undefined);

  const isAllAnswered = CONDITION_CARDS.every((c) => isCardComplete(c.id));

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
            NASA-TLX Assessment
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
            const cardDone = isCardComplete(card.id);
            const answeredInCard = TLX_DIMENSIONS.filter((d) => condValues[d.key] !== undefined).length;

            return (
              <div
                key={card.id}
                style={{
                  minWidth: 0,
                  background: 'var(--sunken)',
                  border: cardDone ? `1.5px solid ${card.accentColor}` : '1px solid var(--line)',
                  borderRadius: '14px',
                  padding: '14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                  transition: 'border-color 0.15s ease'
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
                  <span className="meta" style={{ fontFamily: 'var(--f-mono)', fontSize: '0.74rem', color: cardDone ? card.accentColor : 'var(--faint)' }}>
                    {answeredInCard} / {TLX_DIMENSIONS.length}
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {TLX_DIMENSIONS.map((dim) => {
                    const selected = condValues[dim.key];
                    return (
                      <div
                        key={dim.key}
                        style={{
                          background: 'var(--panel)',
                          border: '1px solid var(--line)',
                          padding: '9px 11px',
                          borderRadius: '9px'
                        }}
                      >
                        <div style={{ fontWeight: 600, fontSize: '0.8rem', color: 'var(--ink)' }}>{dim.name}</div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--muted)', marginBottom: '7px', lineHeight: 1.35 }}>
                          {dim.desc}
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: '4px', marginBottom: '5px' }}>
                          {[1, 2, 3, 4, 5, 6, 7].map((num) => (
                            <button
                              key={num}
                              type="button"
                              className="ibtn"
                              aria-pressed={selected === num}
                              onClick={() => handleSelect(card.id, dim.key, num)}
                              style={{
                                width: '100%',
                                minWidth: 0,
                                padding: 0,
                                height: '30px',
                                borderRadius: '6px',
                                fontWeight: 600,
                                fontSize: '0.8rem',
                                background: selected === num ? 'var(--raised)' : 'var(--sunken)',
                                color: selected === num ? 'var(--ink)' : 'var(--muted)',
                                border: selected === num ? `1.5px solid ${card.accentColor}` : '1px solid var(--line)',
                                cursor: 'pointer',
                                transition: 'all 0.12s ease'
                              }}
                            >
                              {num}
                            </button>
                          ))}
                        </div>
                        <div className="edge" style={{ color: 'var(--faint)', fontSize: '0.66rem' }}>
                          <span>1: Strongly disagree</span>
                          <span>4: Neutral</span>
                          <span>7: Strongly agree</span>
                        </div>
                      </div>
                    );
                  })}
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
                aria-label="Back"
                title="Back"
                style={{
                  height: '40px',
                  width: '40px',
                  padding: 0,
                  borderRadius: '10px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon name="i-arrow-left" size="sm" />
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
              disabled={!isAllAnswered}
              onClick={() => isAllAnswered && onComplete(values)}
              style={{
                height: '40px',
                padding: '0 18px',
                borderRadius: '10px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                fontWeight: 600,
                cursor: !isAllAnswered ? 'default' : 'pointer'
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
