import React, { useState } from 'react';
import { Icon } from '../../../components/common/Icon';
import { ProblemCondition } from '../../../core/storage/types';
import { CONDITION_CARDS } from './condition-cards';

const AGENCY_QUESTIONS = [
  { key: 'q1', text: 'I felt that I was the one controlling the problem-solving steps.' },
  { key: 'q2', text: 'The hints helped me understand the transformation rules rather than giving away the answer.' },
  { key: 'q3', text: 'I felt confident in my ability to solve similar puzzles in the future.' }
];

interface AgencyStepProps {
  onComplete: (ratingsByCondition: Record<ProblemCondition, Record<string, number>>) => void;
  onBack?: () => void;
}

export const AgencyStep: React.FC<AgencyStepProps> = ({ onComplete, onBack }) => {
  const [ratings, setRatings] = useState<Record<ProblemCondition, Record<string, number>>>({
    static: {},
    animated: {},
    mixed: {}
  });

  const isCardComplete = (cond: ProblemCondition) =>
    AGENCY_QUESTIONS.every((q) => ratings[cond][q.key] !== undefined);

  const isAllAnswered = CONDITION_CARDS.every((c) => isCardComplete(c.id));

  const setRating = (cond: ProblemCondition, qKey: string, num: number) => {
    setRatings((prev) => ({
      ...prev,
      [cond]: {
        ...prev[cond],
        [qKey]: num
      }
    }));
  };

  return (
    <div style={{ maxWidth: '1160px', margin: '24px auto', width: '100%' }}>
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
          <div className="eyebrow">User autonomy</div>
          <h2 className="ptitle" style={{ fontSize: '1.35rem', margin: '4px 0 8px' }}>
            Sense of Agency & Control by Clue Category
          </h2>
          <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.9rem', lineHeight: 1.5 }}>
            Rate your agreement from 1 (Strongly disagree) to 7 (Strongly agree) for each clue category.
          </p>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: '14px'
          }}
        >
          {CONDITION_CARDS.map((card) => {
            const cardDone = isCardComplete(card.id);
            const answeredInCard = AGENCY_QUESTIONS.filter((q) => ratings[card.id][q.key] !== undefined).length;

            return (
              <div
                key={card.id}
                style={{
                  background: 'var(--sunken)',
                  border: cardDone ? `1.5px solid ${card.accentColor}` : '1px solid var(--line)',
                  borderRadius: '14px',
                  padding: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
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
                      fontSize: '0.76rem',
                      color: cardDone ? card.accentColor : 'var(--faint)'
                    }}
                  >
                    {answeredInCard} / {AGENCY_QUESTIONS.length}
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {AGENCY_QUESTIONS.map((q) => {
                    const selected = ratings[card.id][q.key];
                    return (
                      <div
                        key={q.key}
                        style={{
                          background: 'var(--panel)',
                          border: '1px solid var(--line)',
                          padding: '12px',
                          borderRadius: '10px'
                        }}
                      >
                        <div style={{ fontWeight: 500, fontSize: '0.82rem', color: 'var(--fg)', marginBottom: '8px', lineHeight: 1.4 }}>
                          {q.text}
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '4px' }}>
                          {[1, 2, 3, 4, 5, 6, 7].map((num) => (
                            <button
                              key={num}
                              type="button"
                              className="ibtn"
                              aria-pressed={selected === num}
                              onClick={() => setRating(card.id, q.key, num)}
                              style={{
                                width: '100%',
                                height: '34px',
                                borderRadius: '7px',
                                fontWeight: 600,
                                fontSize: '0.84rem',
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
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <div className="edge" style={{ borderTop: '1px solid var(--line)', paddingTop: '16px' }}>
          <div className="l" style={{ gap: '12px', alignItems: 'center' }}>
            {onBack && (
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
            )}
            <div className="meta" style={{ fontSize: '0.82rem' }}>
              1: Strongly disagree · 7: Strongly agree
            </div>
          </div>
          <div className="r">
            <button
              type="button"
              className="ibtn primary"
              disabled={!isAllAnswered}
              onClick={() => onComplete(ratings)}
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
