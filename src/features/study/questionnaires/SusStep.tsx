import React, { useState } from 'react';
import { Icon } from '../../../components/common/Icon';
import { ProblemCondition } from '../../../core/storage/types';
import { CONDITION_CARDS } from './condition-cards';

const SUS_QUESTIONS = [
  { key: 'sus1', text: 'I think that I would like to use this system frequently.' },
  { key: 'sus2', text: 'I found the system unnecessarily complex.' },
  { key: 'sus3', text: 'I thought the system was easy to use.' },
  { key: 'sus4', text: 'I think that I would need the support of a technical person to be able to use this system.' },
  { key: 'sus5', text: 'I felt very confident using the system.' }
];

interface SusStepProps {
  onComplete: (ratingsByCondition: Record<ProblemCondition, Record<string, number>>, comments: string) => void;
  onBack?: () => void;
}

export const SusStep: React.FC<SusStepProps> = ({ onComplete, onBack }) => {
  const [ratings, setRatings] = useState<Record<ProblemCondition, Record<string, number>>>({
    static: {},
    animated: {},
    mixed: {}
  });
  const [comments, setComments] = useState('');

  const isCardComplete = (cond: ProblemCondition) =>
    SUS_QUESTIONS.every((q) => ratings[cond][q.key] !== undefined);

  const isComplete = CONDITION_CARDS.every((c) => isCardComplete(c.id));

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
          <div className="eyebrow">Experience evaluation</div>
          <h2 className="ptitle" style={{ fontSize: '1.3rem', margin: '4px 0 0' }}>
            System Usability Scale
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
            const cardDone = isCardComplete(card.id);
            const answeredInCard = SUS_QUESTIONS.filter((q) => ratings[card.id][q.key] !== undefined).length;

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
                  <span
                    className="meta"
                    style={{
                      fontFamily: 'var(--f-mono)',
                      fontSize: '0.74rem',
                      color: cardDone ? card.accentColor : 'var(--faint)'
                    }}
                  >
                    {answeredInCard} / {SUS_QUESTIONS.length}
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {SUS_QUESTIONS.map((q) => {
                    const selected = ratings[card.id][q.key];
                    return (
                      <div
                        key={q.key}
                        style={{
                          background: 'var(--panel)',
                          border: '1px solid var(--line)',
                          padding: '9px 11px',
                          borderRadius: '9px'
                        }}
                      >
                        <div style={{ fontWeight: 500, fontSize: '0.78rem', color: 'var(--fg)', marginBottom: '7px', lineHeight: 1.35 }}>
                          {q.text}
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: '4px', marginBottom: '5px' }}>
                          {[1, 2, 3, 4, 5, 6, 7].map((num) => (
                            <button
                              key={num}
                              type="button"
                              className="ibtn"
                              aria-pressed={selected === num}
                              onClick={() => setRating(card.id, q.key, num)}
                              style={{
                                width: '100%',
                                minWidth: 0,
                                padding: 0,
                                height: '32px',
                                borderRadius: '6px',
                                fontWeight: 600,
                                fontSize: '0.82rem',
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

        <div style={{ marginTop: '4px' }}>
          <label className="lbl" style={{ display: 'block', marginBottom: '6px' }}>
            Additional comments (optional)
          </label>
          <textarea
            rows={3}
            value={comments}
            onChange={(e) => setComments(e.target.value)}
            placeholder="Which clue category (Static, Animated, or Mixed) worked best or worst for you, and why?"
            style={{
              width: '100%',
              background: 'var(--sunken)',
              border: '1px solid var(--line)',
              borderRadius: '10px',
              padding: '10px 12px',
              color: 'var(--ink)',
              fontSize: '0.88rem',
              resize: 'vertical'
            }}
          />
        </div>

        <div className="edge" style={{ borderTop: '1px solid var(--line)', paddingTop: '16px' }}>
          <div className="l" style={{ gap: '12px', alignItems: 'center' }}>
            {onBack && (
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
            )}
          </div>
          <div className="r">
            <button
              type="button"
              className="ibtn primary"
              disabled={!isComplete}
              onClick={() => onComplete(ratings, comments)}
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
              <span>Complete Study</span>
              <Icon name="i-check" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
