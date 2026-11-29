import React, { useState } from 'react';
import { Icon } from '../../components/common/Icon';
import { HeroPuzzleIllustration } from '../../components/common/HeroPuzzleIllustration';
import { LocalStore } from '../../core/storage/local-store';

interface WelcomeStepProps {
  onStart: (pid: string, mode: 'static' | 'animation' | 'randomise' | 'curated', device: string) => void;
}

export const WelcomeStep: React.FC<WelcomeStepProps> = ({ onStart }) => {
  const [pid] = useState(() => LocalStore.getNextParticipantId());
  const [device, setDevice] = useState<'laptop' | 'tablet'>('laptop');
  const [consent, setConsent] = useState(false);

  const devices = [
    { id: 'laptop', icon: 'i-laptop', label: 'Laptop' },
    { id: 'tablet', icon: 'i-tablet', label: 'Tablet' }
  ] as const;

  return (
    <div style={{ maxWidth: '540px', margin: '32px auto', width: '100%' }}>
      <div
        className="panel"
        style={{
          borderRadius: '20px',
          padding: '32px 28px',
          boxShadow: 'none',
          border: '1px solid var(--line)',
          display: 'flex',
          flexDirection: 'column',
          gap: '24px'
        }}
      >
        {/* Header */}
        <div style={{ textAlign: 'center' }}>
          <div style={{ margin: '0 auto 12px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
            <HeroPuzzleIllustration size={60} />
          </div>
          <h2 style={{ margin: '0 0 6px', fontSize: '1.45rem', fontWeight: 600, letterSpacing: '-0.01em' }}>
            Transformation-EyeGaze Study
          </h2>
          <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.9rem', lineHeight: 1.5 }}>
            Infer the rule from A to B and apply it to C across 15 visual analogy puzzles.
          </p>
        </div>

        {/* Experiment Design Info Card */}
        <div
          style={{
            padding: '14px 16px',
            borderRadius: '12px',
            background: 'var(--sunken)',
            border: '1px solid var(--line)',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Icon name="i-shuffle" size="sm" />
            <span style={{ fontWeight: 600, fontSize: '0.88rem', color: 'var(--ink)' }}>
              15 Curated Trials · Within-Subjects Experiment
            </span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginTop: '4px' }}>
            <div style={{ padding: '8px', background: 'var(--raised)', borderRadius: '8px', border: '1px solid var(--line)', textAlign: 'center' }}>
              <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--ink)' }}>5 Animated</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>Morphing clues</div>
            </div>
            <div style={{ padding: '8px', background: 'var(--raised)', borderRadius: '8px', border: '1px solid var(--line)', textAlign: 'center' }}>
              <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--ink)' }}>5 Static</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>Textual clues</div>
            </div>
            <div style={{ padding: '8px', background: 'var(--raised)', borderRadius: '8px', border: '1px solid var(--line)', textAlign: 'center' }}>
              <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--ink)' }}>5 Mixed</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>Dual-coding clues</div>
            </div>
          </div>
          <p style={{ margin: '4px 0 0', fontSize: '0.76rem', color: 'var(--faint)', lineHeight: 1.4 }}>
            Clues are randomly sampled from the question banks and interleaved for each session to ensure unbiased gaze analysis.
          </p>
        </div>

        {/* Participant & Device */}
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '14px', alignItems: 'end' }}>
          <div>
            <label className="lbl" htmlFor="pidInput" style={{ display: 'block', marginBottom: '6px' }}>
              Participant ID
            </label>
            <input
              id="pidInput"
              value={pid}
              readOnly
              tabIndex={-1}
              aria-readonly="true"
              style={{
                width: '100%',
                height: '38px',
                background: 'var(--sunken)',
                border: '1px solid var(--line)',
                borderRadius: '10px',
                padding: '0 12px',
                fontFamily: 'var(--f-mono)',
                fontSize: '0.92rem',
                fontWeight: 600,
                letterSpacing: '0.04em',
                color: 'var(--ink)',
                cursor: 'default',
                userSelect: 'all',
                outline: 'none'
              }}
            />
          </div>

          <div>
            <div className="lbl" style={{ marginBottom: '6px' }}>
              Device
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gap: '4px',
                background: 'var(--sunken)',
                padding: '3px',
                borderRadius: '10px',
                border: '1px solid var(--line)',
                height: '38px'
              }}
            >
              {devices.map((d) => {
                const isSelected = device === d.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setDevice(d.id)}
                    style={{
                      border: 0,
                      background: isSelected ? 'var(--raised)' : 'transparent',
                      color: isSelected ? 'var(--ink)' : 'var(--muted)',
                      borderRadius: '7px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                      fontSize: '0.82rem',
                      fontWeight: 500,
                      cursor: 'pointer',
                      transition: 'background-color 0.12s ease'
                    }}
                  >
                    <Icon name={d.icon} size="sm" />
                    <span>{d.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Consent Checkbox */}
        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            padding: '12px 14px',
            borderRadius: '12px',
            background: 'var(--sunken)',
            border: '1px solid var(--line)',
            fontSize: '0.84rem',
            color: 'var(--muted)',
            cursor: 'pointer'
          }}
        >
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            style={{ width: '18px', height: '18px', accentColor: 'var(--ink)', cursor: 'pointer' }}
          />
          <span>I agree to participate and enable anonymous eye tracking.</span>
        </label>

        {/* Start Button */}
        <button
          type="button"
          disabled={!consent || !pid.trim()}
          onClick={() => onStart(pid.trim(), 'curated', device)}
          className="ibtn primary"
          style={{
            width: '100%',
            height: '44px',
            borderRadius: '12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            fontSize: '0.94rem',
            fontWeight: 600,
            cursor: !consent || !pid.trim() ? 'default' : 'pointer'
          }}
        >
          <span>Start Study</span>
          <Icon name="i-arrow" />
        </button>
      </div>
    </div>
  );
};
