import React from 'react';
import { Icon } from '../../components/common/Icon';

interface IntroStepProps {
  mode: 'static' | 'animation' | 'randomise' | 'curated';
  onBegin: () => void;
  onBack?: () => void;
}

export const IntroStep: React.FC<IntroStepProps> = ({ mode: _mode, onBegin, onBack }) => {
  return (
    <div style={{ maxWidth: '580px', margin: '32px auto', width: '100%' }}>
      <div
        className="panel"
        style={{
          borderRadius: '20px',
          padding: '32px 28px',
          boxShadow: 'none',
          border: '1px solid var(--line)',
          display: 'flex',
          flexDirection: 'column',
          gap: '20px'
        }}
      >
        <div>
          <div className="eyebrow">Study overview</div>
          <h2 className="ptitle" style={{ fontSize: '1.35rem', margin: '4px 0 8px' }}>
            Visual Reasoning Procedure
          </h2>
          <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.9rem', lineHeight: 1.5 }}>
            You will solve 15 geometric analogy puzzles (5 animated, 5 static text, 5 mixed clues). Infer how Figure A transforms into Figure B, and apply the same rules to Figure C.
          </p>
        </div>

        <div
          style={{
            background: 'var(--sunken)',
            border: '1px solid var(--line)',
            borderRadius: '12px',
            padding: '16px 18px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px'
          }}
        >
          <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', fontSize: '0.88rem' }}>
            <span style={{ color: 'var(--accent)', fontWeight: 600 }}>1.</span>
            <span style={{ color: 'var(--fg)', lineHeight: 1.45 }}>
              Observe figures <b>A</b>, <b>B</b>, and <b>C</b> on the left screen.
            </span>
          </div>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', fontSize: '0.88rem' }}>
            <span style={{ color: 'var(--accent)', fontWeight: 600 }}>2.</span>
            <span style={{ color: 'var(--fg)', lineHeight: 1.45 }}>
              Use the transformation clues on the right if you need guidance.
            </span>
          </div>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', fontSize: '0.88rem' }}>
            <span style={{ color: 'var(--accent)', fontWeight: 600 }}>3.</span>
            <span style={{ color: 'var(--fg)', lineHeight: 1.45 }}>
              Select candidate Option 1–4 and click <b>Confirm answer</b> when ready.
            </span>
          </div>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', fontSize: '0.88rem' }}>
            <span style={{ color: 'var(--ok)', fontWeight: 600 }}>4.</span>
            <span style={{ color: 'var(--fg)', lineHeight: 1.45 }}>
              Before Question 1 starts, you will calibrate the eye-tracker and verify gaze accuracy.
            </span>
          </div>
        </div>

        <div className="edge" style={{ borderTop: '1px solid var(--line)', paddingTop: '16px' }}>
          <div className="l">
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
              onClick={onBegin}
              style={{
                height: '40px',
                padding: '0 18px',
                borderRadius: '10px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                fontWeight: 600
              }}
            >
              <span>Proceed to Eye-Gaze Calibration</span>
              <Icon name="i-arrow" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
