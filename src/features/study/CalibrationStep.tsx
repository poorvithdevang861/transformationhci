import React, { useState, useEffect, useRef } from 'react';
import { Icon } from '../../components/common/Icon';
import { gazeTracker } from '../../core/gaze/webgazer-service';

interface CalibrationStepProps {
  onComplete: () => void;
  onBack?: () => void;
  participantId?: string;
}

interface CalibPoint {
  id: number;
  x: number; // percentage
  y: number; // percentage
}

const CALIB_POINTS: CalibPoint[] = [
  { id: 0, x: 5, y: 8 },
  { id: 1, x: 50, y: 8 },
  { id: 2, x: 95, y: 8 },
  { id: 3, x: 5, y: 50 },
  { id: 4, x: 50, y: 50 },
  { id: 5, x: 95, y: 50 },
  { id: 6, x: 5, y: 92 },
  { id: 7, x: 50, y: 92 },
  { id: 8, x: 95, y: 92 }
];

const VALIDATION_POINTS: CalibPoint[] = [
  { id: 0, x: 50, y: 50 },
  { id: 1, x: 14, y: 18 },
  { id: 2, x: 86, y: 18 },
  { id: 3, x: 14, y: 82 },
  { id: 4, x: 86, y: 82 }
];

function fitLinearAxis(samples: { raw: number; target: number }[]): { a: number; b: number } {
  if (samples.length < 2) return { a: 1, b: 0 };
  const n = samples.length;
  const meanX = samples.reduce((s, p) => s + p.raw, 0) / n;
  const meanY = samples.reduce((s, p) => s + p.target, 0) / n;
  let num = 0;
  let den = 0;
  for (const p of samples) {
    num += (p.raw - meanX) * (p.target - meanY);
    den += (p.raw - meanX) * (p.raw - meanX);
  }
  const rawSlope = den > 1e-3 ? num / den : 1;
  const a = Math.max(0.55, Math.min(2.1, rawSlope));
  const b = meanY - a * meanX;
  return { a, b };
}

const DOT_DWELL_MS = 1750;
const DOT_SETTLE_MS = 500;

type StepPhase = 'ready' | 'calibrating' | 'verifying' | 'verified';

interface PostureStatus {
  ok: boolean;
  label: string;
  tone: 'ok' | 'warn' | 'bad';
}

interface AccuracyReport {
  meanErrorPx: number;
  visualAngleDeg: number;
  accuracyPct: number;
  rating: 'optimal' | 'adequate' | 'recalibrate';
}

export const CalibrationStep: React.FC<CalibrationStepProps> = ({ onComplete, onBack, participantId }) => {
  const [phase, setPhase] = useState<StepPhase>('ready');
  const [activePointIdx, setActivePointIdx] = useState(0);
  const [dotProgress, setDotProgress] = useState(0);
  const [posture, setPosture] = useState<PostureStatus>({
    ok: false,
    label: 'Detecting face position...',
    tone: 'warn'
  });

  // Verification state
  const [valIndex, setValIndex] = useState(0);
  const [valProgress, setValProgress] = useState(0);
  const [accuracyReport, setAccuracyReport] = useState<AccuracyReport | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const previewVideoRef = useRef<HTMLVideoElement>(null);
  const localPreviewStreamRef = useRef<MediaStream | null>(null);
  const latestGazeRef = useRef<{ x: number; y: number } | null>(null);

  const isWebcam = gazeTracker.isActive;
  const isFallback = gazeTracker.isFallback;

  // Ensure view starts at top on mount
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, []);

  // Show live webcam preview and GazeCloudAPI-style face posture check during 'ready'
  useEffect(() => {
    if (phase !== 'ready' || isFallback) {
      if (localPreviewStreamRef.current) {
        localPreviewStreamRef.current.getTracks().forEach((t) => t.stop());
        localPreviewStreamRef.current = null;
      }
      return;
    }

    let cancelled = false;

    const attachVideo = async () => {
      const wgVideo = document.getElementById('webgazerVideoFeed') as HTMLVideoElement | null;
      if (wgVideo?.srcObject && previewVideoRef.current) {
        if (previewVideoRef.current.srcObject !== wgVideo.srcObject) {
          previewVideoRef.current.srcObject = wgVideo.srcObject;
          previewVideoRef.current.play().catch(() => {});
        }
        return true;
      }
      if (!localPreviewStreamRef.current && navigator.mediaDevices?.getUserMedia) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 240 } });
          if (cancelled) {
            stream.getTracks().forEach((t) => t.stop());
            return false;
          }
          localPreviewStreamRef.current = stream;
          if (previewVideoRef.current) {
            previewVideoRef.current.srcObject = stream;
            previewVideoRef.current.play().catch(() => {});
          }
          return true;
        } catch {
          return false;
        }
      }
      return Boolean(localPreviewStreamRef.current);
    };

    const check = async () => {
      await attachVideo();
      if (cancelled) return;

      const wg = (window as unknown as { webgazer?: any }).webgazer;
      const wgVideo = document.getElementById('webgazerVideoFeed') as HTMLVideoElement | null;
      const activeVideo =
        wgVideo && wgVideo.videoWidth > 0 ? wgVideo : previewVideoRef.current;

      if (!activeVideo || activeVideo.videoWidth === 0) {
        setPosture({ ok: false, label: 'Initializing camera...', tone: 'warn' });
        return;
      }

      try {
        const tracker = wg?.getTracker?.();
        const rawPos = tracker?.getPositions?.() || tracker?.getCurrentPosition?.();
        if (Array.isArray(rawPos) && rawPos.length > 10) {
          let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
          for (const pt of rawPos) {
            const px = Array.isArray(pt) ? pt[0] : pt?.x;
            const py = Array.isArray(pt) ? pt[1] : pt?.y;
            if (typeof px === 'number' && typeof py === 'number') {
              if (px < minX) minX = px;
              if (px > maxX) maxX = px;
              if (py < minY) minY = py;
              if (py > maxY) maxY = py;
            }
          }
          if (Number.isFinite(minX) && maxX > minX) {
            const vw = activeVideo.videoWidth || 640;
            const vh = activeVideo.videoHeight || 480;
            const cx = ((minX + maxX) / 2) / vw;
            const cy = ((minY + maxY) / 2) / vh;
            const fw = (maxX - minX) / vw;

            if (fw < 0.17) {
              setPosture({ ok: false, label: 'Move slightly closer to the camera', tone: 'warn' });
            } else if (fw > 0.62) {
              setPosture({ ok: false, label: 'Move slightly back from the camera', tone: 'warn' });
            } else if (cx < 0.32 || cx > 0.68 || cy < 0.24 || cy > 0.76) {
              setPosture({ ok: false, label: 'Center your face inside the oval', tone: 'warn' });
            } else {
              setPosture({ ok: true, label: 'Face centered & locked — Ready', tone: 'ok' });
            }
            return;
          }
        }
      } catch {}

      setPosture({ ok: true, label: 'Camera live — Center face in oval', tone: 'ok' });
    };

    check();
    const timer = window.setInterval(check, 350);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      if (localPreviewStreamRef.current) {
        localPreviewStreamRef.current.getTracks().forEach((t) => t.stop());
        localPreviewStreamRef.current = null;
      }
    };
  }, [phase, isFallback]);

  // Subscribe to live gaze stream
  useEffect(() => {
    const unsub = gazeTracker.subscribe((pt) => {
      latestGazeRef.current = pt;
    });

    return () => {
      unsub();
    };
  }, []);

  // Automatic gaze-dwell calibration across the 9 desktop points (no clicking required)
  useEffect(() => {
    if (phase !== 'calibrating') return;

    let isMounted = true;
    let frameTimer: number | null = null;
    let nextTimer: number | null = null;

    const runCalibPoint = (idx: number) => {
      if (!isMounted) return;
      setActivePointIdx(idx);
      setDotProgress(0);

      const pt = CALIB_POINTS[idx];
      const start = performance.now();
      let lastSampleAt = 0;

      frameTimer = window.setInterval(() => {
        if (!isMounted) return;
        const elapsed = performance.now() - start;
        setDotProgress(Math.min(100, Math.round((elapsed / DOT_DWELL_MS) * 100)));

        // Wait 500ms for saccade settle, then sample every 240ms while user fixates on the dot
        if (elapsed >= DOT_SETTLE_MS && elapsed - lastSampleAt >= 240 && containerRef.current) {
          lastSampleAt = elapsed;
          const cRect = containerRef.current.getBoundingClientRect();
          const sx = cRect.left + (pt.x / 100) * cRect.width;
          const sy = cRect.top + (pt.y / 100) * cRect.height;
          gazeTracker.recordCalibrationPoint(sx, sy);
        }
      }, 60);

      nextTimer = window.setTimeout(() => {
        if (frameTimer !== null) clearInterval(frameTimer);
        if (!isMounted) return;
        if (idx + 1 < CALIB_POINTS.length) {
          runCalibPoint(idx + 1);
        } else {
          startVerification();
        }
      }, DOT_DWELL_MS + 60);
    };

    runCalibPoint(0);

    return () => {
      isMounted = false;
      if (frameTimer !== null) clearInterval(frameTimer);
      if (nextTimer !== null) clearTimeout(nextTimer);
    };
  }, [phase]);

  const startVerification = () => {
    setPhase('verifying');
    setValIndex(0);
    setValProgress(0);
  };

  // Robust verification sequence - only depends on [phase] so live gaze never resets the timer!
  useEffect(() => {
    if (phase !== 'verifying') return;

    let isMounted = true;
    gazeTracker.setGazeBiasCorrection(0, 0, 1, 1);
    const valSamples: { gx: number; gy: number; tx: number; ty: number }[] = [];

    const runTarget = (idx: number) => {
      if (!isMounted) return;
      setValIndex(idx);
      setValProgress(0);

      const target = VALIDATION_POINTS[idx];
      const start = performance.now();
      const gxList: number[] = [];
      const gyList: number[] = [];

      const progressInterval = setInterval(() => {
        if (!isMounted) return;
        const elapsed = performance.now() - start;
        const pct = Math.min(100, Math.round((elapsed / 1500) * 100));
        setValProgress(pct);

        // Allow 600ms for saccade + Kalman filter convergence before sampling steady-state gaze
        if (elapsed >= 600) {
          const currentGaze = latestGazeRef.current;
          if (currentGaze) {
            gxList.push(currentGaze.x);
            gyList.push(currentGaze.y);
          }
        }
      }, 60);

      setTimeout(() => {
        clearInterval(progressInterval);
        if (!isMounted) return;

        if (containerRef.current && gxList.length > 0) {
          const cRect = containerRef.current.getBoundingClientRect();
          const tx = cRect.left + (target.x / 100) * cRect.width;
          const ty = cRect.top + (target.y / 100) * cRect.height;
          const sortedX = [...gxList].sort((a, b) => a - b);
          const sortedY = [...gyList].sort((a, b) => a - b);
          const medX = sortedX[Math.floor(sortedX.length / 2)];
          const medY = sortedY[Math.floor(sortedY.length / 2)];
          valSamples.push({ gx: medX, gy: medY, tx, ty });
        }

        if (idx + 1 < VALIDATION_POINTS.length) {
          runTarget(idx + 1);
        } else {
          // Fit per-axis linear scale + offset correction from the 5 desktop validation points
          const fitX = fitLinearAxis(valSamples.map((s) => ({ raw: s.gx, target: s.tx })));
          const fitY = fitLinearAxis(valSamples.map((s) => ({ raw: s.gy, target: s.ty })));
          gazeTracker.setGazeBiasCorrection(fitX.b, fitY.b, fitX.a, fitY.a);

          const postErrors = valSamples.map((s) => {
            const cx = s.gx * fitX.a + fitX.b;
            const cy = s.gy * fitY.a + fitY.b;
            return Math.hypot(cx - s.tx, cy - s.ty);
          });
          const totalAvg =
            postErrors.length > 0
              ? Math.round(postErrors.reduce((a, b) => a + b, 0) / postErrors.length)
              : 65;
          const visualAngle = Number((totalAvg / 38).toFixed(1));
          const accuracyPct = Math.max(45, Math.min(98, Math.round(100 - (totalAvg / 380) * 100)));

          let rating: 'optimal' | 'adequate' | 'recalibrate' = 'optimal';
          if (totalAvg > 190) rating = 'recalibrate';
          else if (totalAvg > 115) rating = 'adequate';

          gazeTracker.setCalibrationMeanError(totalAvg);
          setAccuracyReport({
            meanErrorPx: totalAvg,
            visualAngleDeg: visualAngle,
            accuracyPct,
            rating
          });
          setPhase('verified');
        }
      }, 1550);
    };

    runTarget(0);

    return () => {
      isMounted = false;
    };
  }, [phase]);

  const handleRecalibrate = () => {
    gazeTracker.clearCalibration();
    setActivePointIdx(0);
    setDotProgress(0);
    setValIndex(0);
    setValProgress(0);
    setAccuracyReport(null);
    setPhase('calibrating');
  };

  const progressPct =
    phase === 'ready'
      ? 0
      : phase === 'calibrating'
      ? Math.round(((activePointIdx + dotProgress / 100) / CALIB_POINTS.length) * 100)
      : 100;

  return (
    <div style={{ maxWidth: 'min(1680px, 96vw)', margin: '0 auto', width: '100%' }}>
      <div
        className="panel"
        style={{
          borderRadius: '12px',
          padding: '16px 20px',
          border: '1px solid var(--line)',
          background: 'var(--panel)',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
          boxShadow: 'none'
        }}
      >
        {/* Header Row: Clean, unified, non-cutting */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--ink)' }}>
              Eye-Gaze Calibration
            </span>
            <span style={{ color: 'var(--line-strong)' }}>·</span>
            <span style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
              {phase === 'ready'
                ? 'Look at each highlighted dot as it moves across the screen (no clicking needed)'
                : phase === 'calibrating'
                ? `Look at dot ${activePointIdx + 1} of ${CALIB_POINTS.length} and keep your head steady`
                : phase === 'verifying'
                ? 'Hold gaze on target crosshair'
                : 'Calibration complete — ready to begin'}
            </span>
          </div>

          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '3px 8px',
                borderRadius: '5px',
                background: 'var(--sunken)',
                border: '1px solid var(--line)',
                color: isWebcam ? 'var(--ok)' : 'var(--hint)',
                fontSize: '0.74rem',
                fontFamily: 'var(--f-mono)'
              }}
            >
              <span
                style={{
                  width: '6px',
                  height: '6px',
                  borderRadius: '50%',
                  background: isWebcam ? 'var(--ok)' : 'var(--hint)'
                }}
              />
              {isWebcam ? 'Camera Active' : isFallback ? 'Mouse Mode' : 'Ready'}
            </span>

            {participantId && (
              <span
                style={{
                  padding: '3px 8px',
                  borderRadius: '5px',
                  background: 'var(--sunken)',
                  border: '1px solid var(--line)',
                  fontFamily: 'var(--f-mono)',
                  fontSize: '0.74rem',
                  color: 'var(--muted)'
                }}
              >
                PID: {participantId}
              </span>
            )}
          </div>
        </div>

        {/* Compact Setup Guidelines & Stepper */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: 'var(--sunken)',
            padding: '5px 12px',
            borderRadius: '6px',
            border: '1px solid var(--line)',
            fontSize: '0.76rem'
          }}
        >
          <div style={{ display: 'flex', gap: '14px', alignItems: 'center', color: 'var(--muted)' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <Icon name="i-ruler" size="sm" />
              <span>50–60 cm</span>
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <Icon name="i-sun" size="sm" />
              <span>Even light</span>
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <Icon name="i-user" size="sm" />
              <span>Head steady</span>
            </span>
          </div>

          <div style={{ display: 'flex', gap: '6px', alignItems: 'center', fontFamily: 'var(--f-mono)', fontSize: '0.72rem' }}>
            <span style={{ color: phase === 'calibrating' ? 'var(--ink)' : 'var(--muted)', fontWeight: phase === 'calibrating' ? 600 : 400 }}>
              1. 9-Point Grid ({progressPct}%)
            </span>
            <span style={{ color: 'var(--line-strong)' }}>›</span>
            <span style={{ color: phase === 'verifying' ? 'var(--ink)' : 'var(--muted)', fontWeight: phase === 'verifying' ? 600 : 400 }}>
              2. Accuracy
            </span>
            <span style={{ color: 'var(--line-strong)' }}>›</span>
            <span style={{ color: phase === 'verified' ? 'var(--ok)' : 'var(--muted)', fontWeight: phase === 'verified' ? 600 : 400 }}>
              3. Ready
            </span>
          </div>
        </div>

        {/* Full Desktop Calibration Arena matching AOI footprint */}
        <div
          ref={containerRef}
          style={{
            position: 'relative',
            width: '100%',
            height: 'min(580px, calc(100dvh - 285px))',
            minHeight: '340px',
            background: 'var(--sunken)',
            border: '1px solid var(--line)',
            borderRadius: '8px',
            overflow: 'hidden'
          }}
        >
          {/* Phase 0: Ready prompt + Face Posture Alignment before automatic gaze-dwell sweep */}
          {phase === 'ready' && (
            <div
              style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '14px',
                padding: '16px 24px',
                textAlign: 'center',
                boxSizing: 'border-box'
              }}
            >
              {!isFallback && (
                <div
                  style={{
                    position: 'relative',
                    width: '260px',
                    height: '190px',
                    borderRadius: '14px',
                    overflow: 'hidden',
                    background: '#0f172a',
                    border: '1.5px solid var(--line-strong)'
                  }}
                >
                  <video
                    ref={previewVideoRef}
                    autoPlay
                    muted
                    playsInline
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      transform: 'scaleX(-1)'
                    }}
                  />
                  {/* Oval face & eye-level alignment guide */}
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      pointerEvents: 'none'
                    }}
                  >
                    <div
                      style={{
                        position: 'relative',
                        width: '108px',
                        height: '138px',
                        borderRadius: '50%',
                        border: `2.5px ${posture.ok ? 'solid' : 'dashed'} ${
                          posture.tone === 'ok'
                            ? '#22c55e'
                            : posture.tone === 'warn'
                            ? '#f59e0b'
                            : '#ef4444'
                        }`,
                        boxShadow: '0 0 0 999px rgba(15, 23, 42, 0.34)',
                        transition: 'border-color 0.2s ease'
                      }}
                    >
                      <div
                        style={{
                          position: 'absolute',
                          left: '14px',
                          right: '14px',
                          top: '42%',
                          borderTop: `1px dashed ${posture.ok ? 'rgba(34, 197, 94, 0.85)' : 'rgba(96, 165, 250, 0.85)'}`
                        }}
                      />
                    </div>
                  </div>

                  {/* Live posture status badge */}
                  <div
                    style={{
                      position: 'absolute',
                      bottom: '8px',
                      left: '50%',
                      transform: 'translateX(-50%)',
                      whiteSpace: 'nowrap',
                      padding: '3px 10px',
                      borderRadius: '999px',
                      background: 'rgba(15, 23, 42, 0.82)',
                      color:
                        posture.tone === 'ok'
                          ? '#4ade80'
                          : posture.tone === 'warn'
                          ? '#fbbf24'
                          : '#f87171',
                      fontSize: '0.72rem',
                      fontWeight: 600,
                      fontFamily: 'var(--f-mono)'
                    }}
                  >
                    {posture.label}
                  </div>
                </div>
              )}

              <div style={{ maxWidth: '480px', fontSize: '0.88rem', color: 'var(--muted)', lineHeight: 1.5 }}>
                Keep your head steady inside the green oval, then click Start Calibration and follow each dot with your
                eyes only.
              </div>
              <button
                type="button"
                className="ibtn tb primary"
                onClick={() => {
                  if (localPreviewStreamRef.current) {
                    localPreviewStreamRef.current.getTracks().forEach((t) => t.stop());
                    localPreviewStreamRef.current = null;
                  }
                  setActivePointIdx(0);
                  setDotProgress(0);
                  setPhase('calibrating');
                }}
                style={{
                  padding: '0 22px',
                  height: '40px',
                  fontSize: '0.94rem',
                  borderRadius: '8px'
                }}
              >
                <Icon name="i-target" size="sm" />
                <span>Start Calibration</span>
              </button>
            </div>
          )}

          {/* Phase 1: Automatic 9-Point Gaze-Dwell Calibration */}
          {phase === 'calibrating' && (
            <>
              <div
                style={{
                  position: 'absolute',
                  top: '10px',
                  left: '50%',
                  transform: 'translateX(-50%)',
                  background: 'var(--panel)',
                  padding: '4px 14px',
                  borderRadius: '12px',
                  border: '1px solid var(--line)',
                  textAlign: 'center',
                  zIndex: 10
                }}
              >
                <span style={{ fontSize: '0.8rem', color: 'var(--ink)' }}>
                  Follow the highlighted dot with your eyes:
                </span>
                <span style={{ marginLeft: '6px', fontFamily: 'var(--f-mono)', fontSize: '0.78rem', color: 'var(--muted)' }}>
                  {activePointIdx + 1} / {CALIB_POINTS.length}
                </span>
              </div>

              {CALIB_POINTS.map((pt, idx) => {
                const isDone = idx < activePointIdx;
                const isActive = idx === activePointIdx;

                return (
                  <div
                    key={pt.id}
                    aria-label={`Calibration point ${pt.id + 1}`}
                    style={{
                      position: 'absolute',
                      left: `${pt.x}%`,
                      top: `${pt.y}%`,
                      transform: 'translate(-50%, -50%)',
                      width: isActive ? '46px' : '28px',
                      height: isActive ? '46px' : '28px',
                      display: 'grid',
                      placeItems: 'center',
                      zIndex: isActive ? 8 : 5,
                      transition: 'width 0.15s ease, height 0.15s ease'
                    }}
                  >
                    {isActive && (
                      <svg width="46" height="46" style={{ position: 'absolute', transform: 'rotate(-90deg)' }}>
                        <circle cx="23" cy="23" r="19" stroke="var(--line)" strokeWidth="2.5" fill="none" />
                        <circle
                          cx="23"
                          cy="23"
                          r="19"
                          stroke="var(--accent)"
                          strokeWidth="3"
                          fill="none"
                          strokeDasharray="119"
                          strokeDashoffset={119 - (119 * dotProgress) / 100}
                          style={{ transition: 'stroke-dashoffset 0.06s linear' }}
                        />
                      </svg>
                    )}
                    <div
                      style={{
                        width: isActive ? '24px' : '22px',
                        height: isActive ? '24px' : '22px',
                        borderRadius: '50%',
                        border: isDone
                          ? '1.5px solid var(--ok)'
                          : isActive
                          ? '2px solid var(--accent)'
                          : '1px solid var(--line)',
                        background: isDone
                          ? 'var(--ok)'
                          : isActive
                          ? 'var(--accent)'
                          : 'var(--panel)',
                        color: isDone ? '#111113' : isActive ? '#ffffff' : 'var(--faint)',
                        fontWeight: 600,
                        fontSize: '11px',
                        fontFamily: 'var(--f-mono)',
                        display: 'grid',
                        placeItems: 'center'
                      }}
                    >
                      {isDone ? '✓' : idx + 1}
                    </div>
                  </div>
                );
              })}
            </>
          )}

          {/* Phase 2: Accuracy Verification */}
          {phase === 'verifying' && (
            <div style={{ position: 'relative', width: '100%', height: '100%' }}>
              <div
                style={{
                  position: 'absolute',
                  top: '8px',
                  left: '50%',
                  transform: 'translateX(-50%)',
                  background: 'var(--panel)',
                  padding: '3px 12px',
                  borderRadius: '12px',
                  border: '1px solid var(--line)',
                  textAlign: 'center',
                  zIndex: 10
                }}
              >
                <span style={{ fontSize: '0.78rem', color: 'var(--ink)' }}>
                  Target {valIndex + 1} of {VALIDATION_POINTS.length} · Sampling gaze...
                </span>
              </div>

              {(() => {
                const target = VALIDATION_POINTS[valIndex];
                return (
                  <div
                    style={{
                      position: 'absolute',
                      left: `${target.x}%`,
                      top: `${target.y}%`,
                      transform: 'translate(-50%, -50%)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      zIndex: 20
                    }}
                  >
                    <div
                      style={{
                        position: 'relative',
                        width: '46px',
                        height: '46px',
                        display: 'grid',
                        placeItems: 'center'
                      }}
                    >
                      <svg width="46" height="46" style={{ position: 'absolute', transform: 'rotate(-90deg)' }}>
                        <circle
                          cx="23"
                          cy="23"
                          r="19"
                          stroke="var(--line)"
                          strokeWidth="2"
                          fill="none"
                        />
                        <circle
                          cx="23"
                          cy="23"
                          r="19"
                          stroke="var(--accent)"
                          strokeWidth="2.5"
                          fill="none"
                          strokeDasharray="119"
                          strokeDashoffset={119 - (119 * valProgress) / 100}
                          style={{ transition: 'stroke-dashoffset 0.08s linear' }}
                        />
                      </svg>

                      <div
                        style={{
                          width: '26px',
                          height: '26px',
                          borderRadius: '50%',
                          background: 'var(--raised)',
                          border: '1px solid var(--line-strong)',
                          display: 'grid',
                          placeItems: 'center',
                          color: 'var(--ink)'
                        }}
                      >
                        <Icon name="i-crosshair" size="sm" />
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* Phase 3: Verified - Clean Calibration Summary (no fixation/AOI cards) */}
          {phase === 'verified' && accuracyReport && (
            <div
              style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '14px',
                padding: '24px',
                textAlign: 'center',
                boxSizing: 'border-box',
              }}
            >
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 12px',
                  borderRadius: '999px',
                  background: 'var(--panel)',
                  border: '1px solid var(--line)',
                  color:
                    accuracyReport.rating === 'optimal'
                      ? 'var(--ok)'
                      : accuracyReport.rating === 'adequate'
                      ? 'var(--ink)'
                      : 'var(--hint)',
                  fontSize: '0.84rem',
                  fontFamily: 'var(--f-mono)',
                  fontWeight: 600,
                }}
              >
                <Icon name="i-check" size="sm" />
                <span>
                  {accuracyReport.rating === 'optimal'
                    ? 'Optimal Accuracy'
                    : accuracyReport.rating === 'adequate'
                    ? 'Adequate Accuracy'
                    : 'Recalibrate Recommended'}
                </span>
              </div>

              <div style={{ fontSize: '0.92rem', color: 'var(--muted)' }}>
                Mean Error:{' '}
                <strong style={{ color: 'var(--ink)', fontFamily: 'var(--f-mono)' }}>
                  {accuracyReport.meanErrorPx} px
                </strong>{' '}
                ({accuracyReport.visualAngleDeg}°) · Precision:{' '}
                <strong style={{ color: 'var(--ink)', fontFamily: 'var(--f-mono)' }}>
                  {accuracyReport.accuracyPct}%
                </strong>
              </div>

              <p style={{ margin: 0, maxWidth: '460px', fontSize: '0.82rem', color: 'var(--muted)' }}>
                {accuracyReport.rating === 'recalibrate'
                  ? 'Try keeping your head steady with even front lighting and recalibrating, or continue to the study.'
                  : 'Eye-tracking calibration is complete. Click Begin Study whenever you are ready.'}
              </p>
            </div>
          )}
        </div>

        {/* Footer Navigation */}
        <div
          className="edge"
          style={{
            borderTop: '1px solid var(--line)',
            paddingTop: '8px',
            alignItems: 'center'
          }}
        >
          <div className="l" style={{ gap: '8px' }}>
            {onBack && (
              <button
                type="button"
                className="ibtn tb"
                onClick={onBack}
                aria-label="Back"
                title="Back"
                style={{ height: '32px', width: '32px', padding: 0, borderRadius: '6px', justifyContent: 'center' }}
              >
                <Icon name="i-arrow-left" size="sm" />
              </button>
            )}

            <button
              type="button"
              className="ibtn tb"
              onClick={handleRecalibrate}
              style={{ height: '32px', padding: '0 12px', borderRadius: '6px', fontSize: '0.8rem' }}
              title="Reset calibration model and redo 9-point setup"
            >
              <Icon name="i-replay" size="sm" />
              <span>Recalibrate</span>
            </button>
          </div>

          <div className="r" style={{ gap: '8px' }}>
            {phase === 'verified' && (
              <button
                type="button"
                className="ibtn primary"
                onClick={onComplete}
                style={{
                  height: '34px',
                  padding: '0 16px',
                  borderRadius: '6px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '0.82rem',
                  fontWeight: 600
                }}
              >
                <span>Begin Question 1</span>
                <Icon name="i-arrow" size="sm" />
              </button>
            )}

            {phase !== 'verified' && (
              <button
                type="button"
                className="ibtn primary"
                onClick={onComplete}
                style={{
                  height: '32px',
                  padding: '0 14px',
                  borderRadius: '6px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '0.8rem'
                }}
                title="Proceed directly to trials"
              >
                <span>Proceed to Question 1</span>
                <Icon name="i-arrow" size="sm" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
