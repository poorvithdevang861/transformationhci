import React, { useState } from 'react';
import { Icon } from '../../../components/common/Icon';
import { ProblemCondition } from '../../../core/storage/types';
import { CONDITION_CARDS } from './condition-cards';

interface EffortStepProps {
  onComplete: (ratingsByCondition: Record<ProblemCondition, number>) => void;
}

export const EffortStep: React.FC<EffortStepProps> = ({ onComplete }) => {
  const [ratings, setRatings] = useState<Partial<Record<ProblemCondition, number>>>({});
  const scale = [1, 2, 3, 4, 5, 6, 7, 8, 9];

  const isComplete = CONDITION_CARDS.every((c) => ratings[c.id] !== undefined);
  const answeredCount = CONDITION_CARDS.filter((c) => ratings[c.id] !== undefined).length;

  return (
    <div style={{ maxWidth: '1120px', margin: '24px auto', width: '100%' }}>
      <div
        className="panel"
        style={{
          borderRadius: '20px',
          padding: '28px',
          boxShadow: 'none',
          border: '1px solid var(--line)',
          display: 'flex',
          flexDirection: 'column',
          gap: '20px'
        }}
      >
        <div>
          <div className="eyebrow">Post-study assessment</div>
          <h2 className="ptitle" style={{ fontSize: '1.35rem', margin: '4px 0 8px' }}>
            Mental Effort by Clue Category
          </h2>
          <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.9rem', lineHeight: 1.5 }}>
            How much mental effort did solving the puzzles require in each clue category? Rate each card from 1 (Very Low) to 9 (Very High).
          </p>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '14px'
          }}
        >
          {CONDITION_CARDS.map((card) => {
            const val = ratings[card.id];
            return (
              <div
                key={card.id}
                style={{
                  background: 'var(--sunken)',
                  border: val !== undefined ? `1.5px solid ${card.accentColor}` : '1px solid var(--line)',
                  borderRadius: '14px',
                  padding: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px',
                  transition: 'border-color 0.15s ease'
                }}
              >
                <div className="edge" style={{ borderBottom: '1px solid var(--line)', paddingBottom: '10px' }}>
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
                        color: card.accentColor
                      }}
                    >
                      <Icon name={card.icon} size="sm" />
                    </span>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--ink)' }}>{card.title}</div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--muted)' }}>{card.subtitle}</div>
                    </div>
                  </div>
                  <span
                    className="meta"
                    style={{
                      fontFamily: 'var(--f-mono)',
                      fontSize: '0.78rem',
                      color: val !== undefined ? card.accentColor : 'var(--faint)'
                    }}
                  >
                    {val !== undefined ? `${val} / 9` : 'Unrated'}
                  </span>
                </div>

                <div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(9, 1fr)', gap: '4px', marginBottom: '8px' }}>
                    {scale.map((num) => (
                      <button
                        key={num}
                        type="button"
                        className="ibtn"
                        aria-pressed={val === num}
                        onClick={() => setRatings((prev) => ({ ...prev, [card.id]: num }))}
                        style={{
                          width: '100%',
                          height: '38px',
                          borderRadius: '8px',
                          fontWeight: 600,
                          fontSize: '0.88rem',
                          background: val === num ? 'var(--raised)' : 'var(--panel)',
                          color: val === num ? 'var(--ink)' : 'var(--muted)',
                          border: val === num ? `1.5px solid ${card.accentColor}` : '1px solid var(--line)',
                          cursor: 'pointer',
                          transition: 'all 0.12s ease'
                        }}
                      >
                        {num}
                      </button>
                    ))}
                  </div>

                  <div className="edge" style={{ color: 'var(--faint)', fontSize: '0.72rem' }}>
                    <span>1: Very Low</span>
                    <span>5: Moderate</span>
                    <span>9: Very High</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="edge" style={{ borderTop: '1px solid var(--line)', paddingTop: '16px' }}>
          <div className="l meta" style={{ fontSize: '0.82rem' }}>
            {isComplete
              ? 'All 3 categories rated'
              : `Rated ${answeredCount} of 3 categories`}
          </div>
          <div className="r">
            <button
              type="button"
              className="ibtn primary"
              disabled={!isComplete}
              onClick={() => isComplete && onComplete(ratings as Record<ProblemCondition, number>)}
              style={{
                height: '40px',
                padding: '0 18px',
                borderRadius: '10px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                fontWeight: 600,
                cursor: !isComplete ? 'default' : 'pointer'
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
