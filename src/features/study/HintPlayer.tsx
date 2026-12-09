import React, { useState, useEffect, useRef } from 'react';
import { ProblemSpec, hintsFor } from '../../core/geometry/spec-parser';
import { opName, opSay, parseOp } from '../../core/geometry/operations';
import { UploadedProblem, netScale } from '../../core/geometry/hint-builder';
import { AnimatedHintStage } from './AnimatedHintStage';
import { HintTimeline } from './HintTimeline';
import { HintControls } from './HintControls';
import { Icon } from '../../components/common/Icon';

interface HintPlayerProps {
  spec: ProblemSpec;
  condition: 'static' | 'animated' | 'mixed';
  windows?: number[];
  animSeconds?: number;
  uploadedProblem?: UploadedProblem;
  onHintsChanged?: (count: number) => void;
  onHintAction?: (action: 'reveal' | 'select' | 'prev' | 'next' | 'replay' | 'pause', hintIdx: number) => void;
}

export const HintPlayer: React.FC<HintPlayerProps> = ({
  spec,
  condition,
  windows = [20, 20, 20, 20],
  animSeconds = 1.6,
  uploadedProblem,
  onHintsChanged,
  onHintAction
}) => {
  const hints = hintsFor(spec);
  const n = uploadedProblem ? uploadedProblem.transforms.length : hints.length;
  const isAnimated = condition === 'animated';
  const hasAnimation = condition === 'animated' || condition === 'mixed';

  // Hints start from the first clue on every question
  const [front, setFront] = useState(0);
  const [view, setView] = useState(0);
  const [paused, setPaused] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [progress, setProgress] = useState(0);
  const [elapsed, setElapsed] = useState<number[]>(() => Array.from({ length: n }, () => 0));

  const lastTimeRef = useRef(performance.now());
  const rafRef = useRef<number | null>(null);
  const holdRef = useRef(0);

  const getWindowMs = (k: number) => (windows[Math.min(k, windows.length - 1)] || 20) * 1000;

  // Initialize with Hint 1 active
  useEffect(() => {
    onHintsChanged?.(1);
  }, []);

  // Auto-advance to the next clue when the current clue's timer completes
  useEffect(() => {
    if (paused || front < 0 || front >= n - 1) return;
    const targetWin = getWindowMs(front);
    if ((elapsed[front] || 0) >= targetWin) {
      const nextFront = front + 1;
      setFront(nextFront);
      if (view === front) {
        setView(nextFront);
        setProgress(0);
        holdRef.current = 250;
      }
      onHintsChanged?.(nextFront + 1);
      onHintAction?.('reveal', nextFront);
    }
  }, [elapsed, front, paused, n, view]);

  // Main timing & animation tick (auto-advances on timer expiry; manual Prev/Next/Timeline also supported)
  useEffect(() => {
    if (front < 0) return;
    lastTimeRef.current = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(100, now - lastTimeRef.current);
      lastTimeRef.current = now;

      if (!paused) {
        setElapsed((prev) => {
          const next = [...prev];
          const targetWin = getWindowMs(front);
          if (next[front] < targetWin) {
            next[front] = Math.min(targetWin, next[front] + dt);
          }
          return next;
        });

        if (hasAnimation) {
          if (holdRef.current > 0) {
            holdRef.current -= dt * speed;
            if (holdRef.current <= 0 && progress >= 1) {
              setProgress(0);
              holdRef.current = 350;
            }
          } else {
            const nextP = progress + (dt * speed) / (animSeconds * 1000);
            if (nextP >= 1) {
              setProgress(1);
              holdRef.current = 900;
            } else {
              setProgress(nextP);
            }
          }
        }
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [front, paused, speed, progress, hasAnimation, animSeconds, n]);

  if (n === 0) return null;

  if (front < 0) {
    return (
      <div
        className="panel hpanel"
        data-aoi="hint-panel"
        style={{ height: '100%', minHeight: '360px', flex: 1, display: 'flex', flexDirection: 'column' }}
      >
        <div className="hint-head" style={{ marginBottom: '12px' }}>
          <div>
            <div className="eyebrow">Transformation clues</div>
            <h3 className="ptitle" style={{ margin: 0 }}>Hint assistant</h3>
          </div>
          <span className="pill">{n} clues available</span>
        </div>

        <div className="hint-empty" style={{ flex: 1, minHeight: '220px' }}>
          <div className="hint-badge">
            <Icon name="i-bulb" />
          </div>
          <div className="hint-copy">
            <b>Need a clue?</b>
            <span>Shows how Figure A turns into Figure B</span>
          </div>
          <button
            type="button"
            className="ibtn tb primary"
            onClick={() => {
              setFront(0);
              setView(0);
              onHintsChanged?.(1);
              onHintAction?.('reveal', 0);
            }}
            style={{ height: '36px', padding: '0 16px', borderRadius: '8px' }}
          >
            <Icon name="i-bulb" />
            <span>Reveal clue 1</span>
          </button>
        </div>
      </div>
    );
  }

  const curHint = hints[view];
  const targetWin = getWindowMs(front);
  const curElapsed = elapsed[front] || 0;
  const remainingSec = Math.max(0, Math.ceil((targetWin - curElapsed) / 1000));
  const sideName = curHint ? (curHint.slot === 0 ? 'Left shape' : 'Right shape') : '';
  const stepOps = uploadedProblem ? uploadedProblem.transforms[view] || [] : [];
  const stepTitle = uploadedProblem
    ? stepOps
        .map((opStr, idx) => `Shape ${idx + 1}: ${opName(parseOp(opStr))}`)
        .join(' · ')
    : `${sideName} · ${opName(curHint.op)}`;

  return (
    <div
      className={`panel hpanel ${condition}`}
      data-aoi="hint-panel"
      style={{ height: '100%', minHeight: '360px', flex: 1, display: 'flex', flexDirection: 'column' }}
    >
      <div className="hint-head" style={{ marginBottom: '10px' }}>
        <div>
          <div className="eyebrow hstep">Clue {view + 1} of {n}</div>
          <div className="hname">
            <Icon name="i-bulb" size="sm" />
            <span>{uploadedProblem ? <b>Transform {view + 1}: </b> : <b>{sideName} · </b>}{uploadedProblem ? stepTitle : opName(curHint.op)}</span>
          </div>
        </div>
        <div
          className="meta"
          style={{
            minWidth: '90px',
            textAlign: 'right',
            justifyContent: 'flex-end',
            fontFamily: 'var(--f-mono)',
            fontSize: '0.8rem',
            fontVariantNumeric: 'tabular-nums'
          }}
        >
          {view === front && curElapsed < targetWin ? (
            <>
              <Icon name="i-timer" size="sm" />
              <span>{paused ? 'Paused' : `${remainingSec}s`}</span>
            </>
          ) : view < front ? (
            <span>Earlier clue</span>
          ) : (
            <span>Unlocked</span>
          )}
        </div>
      </div>

      {condition === 'animated' ? (
        <AnimatedHintStage spec={spec} hints={hints} viewIndex={view} progress={progress} uploadedProblem={uploadedProblem} />
      ) : condition === 'mixed' ? (
        <div className="hint-mixed" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <AnimatedHintStage spec={spec} hints={hints} viewIndex={view} progress={progress} uploadedProblem={uploadedProblem} />
          <div
            className="hint-text"
            style={{
              padding: '8px 12px',
              background: 'var(--sunken)',
              borderRadius: '8px',
              border: '1px solid var(--line)',
              fontSize: '0.86rem'
            }}
          >
            <p className="hsay" style={{ margin: 0 }}>
              {uploadedProblem ? (
                stepOps.map((opStr, idx) => (
                  <span key={idx} style={{ display: 'block' }}>
                    <b>Shape {idx + 1} ({uploadedProblem.A[idx]}):</b> {opSay(parseOp(opStr))}
                  </span>
                ))
              ) : (
                <><b>{sideName} ({curHint.shape}):</b> {opSay(curHint.op)}</>
              )}
            </p>
            {(uploadedProblem ? view > 0 : curHint.step > 0) && (
              <p className="hwhich meta" style={{ margin: '4px 0 0', fontSize: '0.74rem' }}>
                Follows earlier transformation on these shapes
              </p>
            )}
          </div>
        </div>
      ) : (
        <div className="hint-text">
          <p className="hsay">
            {uploadedProblem ? (
              stepOps.map((opStr, idx) => (
                <span key={idx} style={{ display: 'block', marginBottom: '4px' }}>
                  <b>Shape {idx + 1} ({uploadedProblem.A[idx]}):</b> {opSay(parseOp(opStr))}
                </span>
              ))
            ) : (
              <><b>{sideName} ({curHint.shape}):</b> {opSay(curHint.op)}</>
            )}
          </p>
          {(uploadedProblem ? view > 0 : curHint.step > 0) && (
            <p className="hwhich meta">Follows earlier transformation on these shapes</p>
          )}
          {uploadedProblem && (
            <p className="hwhich meta" style={{ marginTop: '6px' }}>
              Net size A → B:{' '}
              {uploadedProblem.A.map((_, i) => `shape ${i + 1} ×${netScale(uploadedProblem.transforms, i).toFixed(2)}`).join(', ')}
            </p>
          )}
        </div>
      )}

      <HintTimeline
        hintsCount={n}
        front={front}
        view={view}
        elapsed={elapsed}
        getWindowMs={getWindowMs}
        onSelectHint={(k) => {
          // Any timeline segment is clickable: jump back, or skip ahead and unlock
          if (k > front) {
            setFront(k);
            setElapsed((prev) => {
              const nextE = [...prev];
              for (let i = 0; i < k; i++) nextE[i] = getWindowMs(i);
              return nextE;
            });
            onHintsChanged?.(k + 1);
            onHintAction?.('reveal', k);
          } else {
            onHintAction?.('select', k);
          }
          setView(k);
          setProgress(0);
          holdRef.current = 250;
        }}
      />

      <HintControls
        view={view}
        totalHints={n}
        paused={paused}
        isAnimated={hasAnimation}
        speed={speed}
        onPrev={() => {
          if (view <= 0) return;
          const nextV = view - 1;
          setView(nextV);
          setProgress(0);
          holdRef.current = 250;
          onHintAction?.('prev', nextV);
        }}
        onTogglePause={() => {
          setPaused((p) => {
            onHintAction?.('pause', view);
            return !p;
          });
        }}
        onReplay={() => {
          setProgress(0);
          holdRef.current = 250;
          setPaused(false);
          onHintAction?.('replay', view);
        }}
        onNext={() => {
          // Never lock on the timer — Next always skips to the following hint
          if (view >= n - 1) return;
          const nextV = view + 1;
          if (nextV > front) {
            setFront(nextV);
            setElapsed((prev) => {
              const nextE = [...prev];
              for (let i = 0; i < nextV; i++) nextE[i] = getWindowMs(i);
              return nextE;
            });
            onHintsChanged?.(nextV + 1);
            onHintAction?.('reveal', nextV);
          } else {
            onHintAction?.('next', nextV);
          }
          setView(nextV);
          setProgress(0);
          holdRef.current = 250;
        }}
        onSpeedChange={setSpeed}
      />
    </div>
  );
};
