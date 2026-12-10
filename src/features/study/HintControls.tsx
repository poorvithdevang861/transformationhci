import React from 'react';
import { Icon } from '../../components/common/Icon';

interface HintControlsProps {
  view: number;
  totalHints: number;
  isAnimated: boolean;
  speed: number;
  onPrev: () => void;
  onReplay: () => void;
  onNext: () => void;
  onSpeedChange: (s: number) => void;
}

export const HintControls: React.FC<HintControlsProps> = ({
  view,
  totalHints,
  isAnimated,
  speed,
  onPrev,
  onReplay,
  onNext,
  onSpeedChange
}) => {
  const atFirst = view <= 0;
  const atLast = view >= totalHints - 1;
  const nextLabel = atLast ? 'Last step' : `Step ${view + 2}`;

  return (
    <div className="hint-ctrl" style={{ marginTop: 'auto', paddingTop: '12px' }}>
      <div className="seg-btns" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
        <button
          type="button"
          className="ibtn tb"
          onClick={onPrev}
          disabled={atFirst}
          aria-label="Previous step"
          title="Previous step"
          style={{
            minWidth: '84px',
            height: '38px',
            padding: '0 12px',
            borderRadius: '10px',
            justifyContent: 'center',
            gap: '6px',
            fontWeight: 500,
          }}
        >
          <Icon name="i-prev" size="sm" />
          <span>Prev</span>
        </button>

        {isAnimated && (
          <button
            type="button"
            className="ibtn tb"
            onClick={onReplay}
            aria-label="Replay transformation"
            title="Replay transformation"
            style={{
              minWidth: '38px',
              height: '38px',
              padding: '0 10px',
              borderRadius: '10px',
              justifyContent: 'center',
            }}
          >
            <Icon name="i-replay" size="sm" />
          </button>
        )}

        <button
          type="button"
          className="ibtn tb primary"
          onClick={onNext}
          disabled={atLast}
          aria-label={atLast ? 'This is the last step' : `Go to step ${view + 2}`}
          title={atLast ? 'Last step' : 'Next step'}
          style={{
            minWidth: '112px',
            height: '38px',
            padding: '0 14px',
            borderRadius: '10px',
            justifyContent: 'center',
            gap: '6px',
            whiteSpace: 'nowrap',
            fontWeight: 600,
            boxShadow: atLast ? 'none' : '0 2px 8px rgba(47, 111, 224, 0.25)',
          }}
        >
          <span>{nextLabel}</span>
          <Icon name="i-next" size="sm" />
        </button>
      </div>

      {isAnimated && (
        <div className="seg speed" aria-label="Playback speed">
          {[0.5, 1, 1.5].map((s) => (
            <button
              key={s}
              type="button"
              className="t"
              aria-pressed={speed === s}
              onClick={() => onSpeedChange(s)}
            >
              {s}×
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
