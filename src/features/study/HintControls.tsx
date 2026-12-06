import React from 'react';
import { Icon } from '../../components/common/Icon';

interface HintControlsProps {
  view: number;
  totalHints: number;
  paused: boolean;
  isAnimated: boolean;
  speed: number;
  onPrev: () => void;
  onTogglePause: () => void;
  onReplay: () => void;
  onNext: () => void;
  onSpeedChange: (s: number) => void;
}

export const HintControls: React.FC<HintControlsProps> = ({
  view,
  totalHints,
  paused,
  isAnimated,
  speed,
  onPrev,
  onTogglePause,
  onReplay,
  onNext,
  onSpeedChange
}) => {
  const atLast = view >= totalHints - 1;
  const nextLabel = atLast ? 'Last hint' : `Hint ${view + 2}`;

  return (
    <div className="hint-ctrl" data-aoi="hint-controls" style={{ marginTop: 'auto', paddingTop: '12px' }}>
      <div className="seg-btns" style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
        <button
          type="button"
          className="ibtn tb"
          onClick={onPrev}
          disabled={view === 0}
          aria-label="Previous hint"
          title="Previous hint"
          style={{ minWidth: '36px', height: '36px', padding: '0 10px', borderRadius: '8px', justifyContent: 'center' }}
        >
          <Icon name="i-prev" size="sm" />
        </button>

        <button
          type="button"
          className="ibtn tb"
          onClick={onTogglePause}
          style={{ minWidth: '88px', height: '36px', padding: '0 12px', borderRadius: '8px', justifyContent: 'center' }}
        >
          <Icon name={paused ? 'i-play' : 'i-pause'} size="sm" />
          <span>{paused ? 'Play' : 'Pause'}</span>
        </button>

        {isAnimated && (
          <button
            type="button"
            className="ibtn tb"
            onClick={onReplay}
            aria-label="Replay transformation"
            title="Replay transformation"
            style={{ minWidth: '36px', height: '36px', padding: '0 10px', borderRadius: '8px', justifyContent: 'center' }}
          >
            <Icon name="i-replay" size="sm" />
          </button>
        )}

        <button
          type="button"
          className="ibtn tb primary"
          onClick={onNext}
          disabled={atLast}
          aria-label={atLast ? 'This is the last hint' : `Go to hint ${view + 2}`}
          title={atLast ? 'Last hint' : 'Skip to next hint'}
          style={{ minWidth: '108px', height: '36px', padding: '0 12px', borderRadius: '8px', justifyContent: 'center', whiteSpace: 'nowrap' }}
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
