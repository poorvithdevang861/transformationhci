import { GazePoint, GazeSessionResult } from './types';
import { detectFixations } from './fixation-detector';
import { computeAoiMetrics, collectAoiRects, extractDomBoundaries } from './aoi-engine';
import { AoiRect, classifyGaze, toleranceFromError } from './aoi-classifier';
import { journeyTracker } from './journey-tracker';

const WEBGAZER_CDN = 'https://cdn.jsdelivr.net/npm/webgazer@3.5.3/dist/webgazer.min.js';

type GazeCallback = (pt: { x: number; y: number }) => void;

class WebGazerService {
  private isCameraActive = false;
  private isRecording = false;
  private isMouseFallback = false;
  private recordedSamples: GazePoint[] = [];
  private recordingStartTime = 0;
  private activeGazeListeners: Set<GazeCallback> = new Set();
  private mouseHandler: ((e: MouseEvent) => void) | null = null;
  private dotEl: HTMLDivElement | null = null;
  private showDot = false;
  private smoothedX: number | null = null;
  private smoothedY: number | null = null;
  private biasScaleX = 1;
  private biasOffsetX = 0;
  private biasScaleY = 1;
  private biasOffsetY = 0;

  // Boundary-aware AOI assignment state
  private aoiRects: AoiRect[] = [];
  private aoiRectsAt = 0;
  private aoiTolerancePx = 40;
  private prevAoiKey: string | undefined;
  private snappedSamples = 0;
  private aoiDirty = true;
  private calibrationMeanErrorPx: number | null = null;
  private resizeListenerBound = false;

  public async connectCamera(): Promise<{ camera: boolean; message: string }> {
    try {
      await this.loadScript(WEBGAZER_CDN);
      const wg = (window as unknown as { webgazer: any }).webgazer;
      if (!wg) throw new Error('WebGazer missing on window');

      wg.params.showVideoPreview = false;
      wg.params.showGazeDot = false;
      if (typeof wg.saveDataAcrossSessions === 'function') wg.saveDataAcrossSessions(false);
      if (typeof wg.setRegression === 'function') wg.setRegression('weightedRidge');
      if (typeof wg.applyKalmanFilter === 'function') wg.applyKalmanFilter(true);
      wg.setGazeListener((data: any) => {
        if (!data) return;
        this.emitGaze(data.x, data.y);
      });

      await wg.begin();

      // Clear any stale session data and disable implicit mouse-move training so only explicit calibration clicks train the model
      if (typeof wg.clearData === 'function') wg.clearData();
      if (typeof wg.removeMouseEventListeners === 'function') wg.removeMouseEventListeners();

      // Explicitly turn off video preview and face boxes so they never obscure questions
      if (typeof wg.showVideoPreview === 'function') wg.showVideoPreview(false);
      if (typeof wg.showPredictionPoints === 'function') wg.showPredictionPoints(false);
      if (typeof wg.showFaceOverlay === 'function') wg.showFaceOverlay(false);
      if (typeof wg.showFaceFeedbackBox === 'function') wg.showFaceFeedbackBox(false);

      const hideVideoElements = () => {
        const ids = [
          'webgazerVideoFeed',
          'webgazerVideoCanvas',
          'webgazerFaceFeedbackBox',
          'webgazerFaceOverlay',
          'webgazerVideoContainer'
        ];
        ids.forEach((id) => {
          const el = document.getElementById(id);
          if (el) {
            el.style.setProperty('display', 'none', 'important');
            el.style.setProperty('visibility', 'hidden', 'important');
            el.style.setProperty('opacity', '0', 'important');
            el.style.setProperty('pointer-events', 'none', 'important');
            el.style.setProperty('position', 'fixed', 'important');
            el.style.setProperty('top', '-9999px', 'important');
            el.style.setProperty('left', '-9999px', 'important');
            el.style.setProperty('width', '0', 'important');
            el.style.setProperty('height', '0', 'important');
          }
        });
      };

      hideVideoElements();
      const hideTimer = setInterval(hideVideoElements, 300);
      setTimeout(() => clearInterval(hideTimer), 12000);

      this.isCameraActive = true;
      this.isMouseFallback = false;
      return { camera: true, message: 'Webcam connected and active.' };
    } catch (err) {
      console.warn('WebGazer unavailable, activating mouse simulation fallback:', err);
      this.enableMouseFallback();
      return { camera: false, message: 'Camera unavailable. Running in Mouse simulation mode.' };
    }
  }

  private enableMouseFallback() {
    this.isMouseFallback = true;
    if (!this.mouseHandler) {
      this.mouseHandler = (e: MouseEvent) => this.emitGaze(e.clientX, e.clientY);
      window.addEventListener('mousemove', this.mouseHandler);
    }
  }

  public subscribe(cb: GazeCallback): () => void {
    this.activeGazeListeners.add(cb);
    return () => this.activeGazeListeners.delete(cb);
  }

  private emitGaze(rawX: number, rawY: number) {
    let x = rawX;
    let y = rawY;
    if (!this.isMouseFallback) {
      if (
        !Number.isFinite(rawX) ||
        !Number.isFinite(rawY) ||
        rawX < -250 ||
        rawX > window.innerWidth + 250 ||
        rawY < -250 ||
        rawY > window.innerHeight + 250
      ) {
        return;
      }

      const cx = rawX * this.biasScaleX + this.biasOffsetX;
      const cy = rawY * this.biasScaleY + this.biasOffsetY;

      if (this.smoothedX === null || this.smoothedY === null) {
        this.smoothedX = cx;
        this.smoothedY = cy;
      } else {
        // Velocity-adaptive smoothing: fast saccades snap quickly, small jitter stays steady inside AOIs
        const dist = Math.hypot(cx - this.smoothedX, cy - this.smoothedY);
        const alpha = dist > 95 ? 0.65 : dist > 35 ? 0.45 : 0.3;
        this.smoothedX = alpha * cx + (1 - alpha) * this.smoothedX;
        this.smoothedY = alpha * cy + (1 - alpha) * this.smoothedY;
      }
      x = Math.max(0, Math.min(window.innerWidth, this.smoothedX));
      y = Math.max(0, Math.min(window.innerHeight, this.smoothedY));
    }

    if (this.showDot) this.updateDot(x, y);
    this.activeGazeListeners.forEach((fn) => fn({ x, y }));

    if (this.isRecording) {
      const now = performance.now();
      if (this.aoiDirty || this.aoiRects.length === 0 || now - this.aoiRectsAt > 250) {
        this.aoiRects = collectAoiRects();
        this.aoiRectsAt = now;
        this.aoiDirty = false;
      }
      const hit = classifyGaze(x, y, this.aoiRects, this.aoiTolerancePx, this.prevAoiKey);
      const target = hit.key;
      this.prevAoiKey = target;
      if (!hit.exact && target !== 'OUTSIDE_REGION') this.snappedSamples++;

      this.recordedSamples.push({
        t: Math.round(now - this.recordingStartTime),
        x: Math.round(x),
        y: Math.round(y),
        target,
        ...(!hit.exact && target !== 'OUTSIDE_REGION' ? { snap: 1 as const } : {})
      });
      journeyTracker.processGazePoint(x, y, target);
    }
  }

  public setCalibrationMeanError(meanErrorPx: number) {
    this.calibrationMeanErrorPx = meanErrorPx;
  }

  public startRecording() {
    this.recordedSamples = [];
    this.snappedSamples = 0;
    this.prevAoiKey = undefined;
    this.aoiDirty = true;
    this.aoiRects = [];
    this.aoiTolerancePx = toleranceFromError(this.calibrationMeanErrorPx);
    setTimeout(() => { this.aoiDirty = true; }, 100);
    if (!this.resizeListenerBound && typeof window !== 'undefined') {
      const dirty = () => { this.aoiDirty = true; };
      window.addEventListener('resize', dirty);
      window.addEventListener('scroll', dirty, true);
      this.resizeListenerBound = true;
    }
    this.recordingStartTime = performance.now();
    this.isRecording = true;
    if (!this.isCameraActive && !this.isMouseFallback) {
      this.enableMouseFallback();
    }
  }

  public stopRecording(rootViewport?: HTMLElement | null): GazeSessionResult {
    this.isRecording = false;
    const duration = Math.round(performance.now() - this.recordingStartTime);

    // Compute coordinate offset so samples and fixations align identically with DOM boundaries
    const rootRect = rootViewport ? rootViewport.getBoundingClientRect() : null;
    const offsetX = rootRect ? Math.round(rootRect.left) : 0;
    const offsetY = rootRect ? Math.round(rootRect.top) : 0;

    const normalizedSamples = this.recordedSamples.map((s) => ({
      ...s,
      x: s.x - offsetX,
      y: s.y - offsetY
    }));

    const fixations = detectFixations(normalizedSamples);
    const aoiMetrics = computeAoiMetrics(this.recordedSamples, fixations, duration);
    const boundaries = extractDomBoundaries(rootViewport ?? document.body);
    const sampleCount = normalizedSamples.length;

    return {
      samples: normalizedSamples,
      fixations,
      aoiMetrics,
      boundaries,
      durationMs: duration,
      gazeQuality: {
        sampleRateHz: duration > 0 ? Math.round((sampleCount / duration) * 1000 * 10) / 10 : 0,
        droppedFrames: 0,
        offscreenSamples: 0,
        validPct: 100,
        snappedPct: sampleCount > 0 ? Math.round((this.snappedSamples / sampleCount) * 1000) / 10 : 0,
        aoiTolerancePx: this.aoiTolerancePx
      }
    };
  }

  public setShowGazeDot(show: boolean) {
    this.showDot = show;
    if (!show && this.dotEl) this.dotEl.style.display = 'none';
  }

  private updateDot(x: number, y: number) {
    if (!this.dotEl) {
      this.dotEl = document.createElement('div');
      this.dotEl.style.cssText =
        'position:fixed;width:16px;height:16px;border-radius:50%;background:rgba(255,64,85,0.85);border:2px solid #fff;pointer-events:none;z-index:99999;transform:translate(-50%,-50%);transition:transform 0.05s ease-out;';
      document.body.appendChild(this.dotEl);
    }
    this.dotEl.style.display = 'block';
    this.dotEl.style.left = x + 'px';
    this.dotEl.style.top = y + 'px';
  }

  private loadScript(src: string): Promise<void> {
    return new Promise((resolve, reject) => {
      if ((window as unknown as { webgazer?: any }).webgazer) return resolve();
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error('Script load error: ' + src));
      document.head.appendChild(s);
    });
  }

  public recordCalibrationPoint(x: number, y: number) {
    try {
      const wg = (window as unknown as { webgazer?: any }).webgazer;
      if (wg && typeof wg.recordScreenPosition === 'function') {
        wg.recordScreenPosition(x, y, 'click');
        // Record 2 additional micro-samples while user fixates on the dot for denser eye-patch training
        setTimeout(() => {
          try { wg.recordScreenPosition(x, y, 'click'); } catch {}
        }, 40);
        setTimeout(() => {
          try { wg.recordScreenPosition(x, y, 'click'); } catch {}
        }, 80);
      }
    } catch (e) {
      console.warn('Error recording calibration point to WebGazer:', e);
    }
  }

  public setGazeBiasCorrection(offsetX: number, offsetY: number, scaleX = 1, scaleY = 1) {
    this.biasScaleX = scaleX;
    this.biasOffsetX = offsetX;
    this.biasScaleY = scaleY;
    this.biasOffsetY = offsetY;
    this.smoothedX = null;
    this.smoothedY = null;
  }

  public clearCalibration() {
    this.smoothedX = null;
    this.smoothedY = null;
    this.biasScaleX = 1;
    this.biasOffsetX = 0;
    this.biasScaleY = 1;
    this.biasOffsetY = 0;
    try {
      const wg = (window as unknown as { webgazer?: any }).webgazer;
      if (wg && typeof wg.clearData === 'function') {
        wg.clearData();
      }
    } catch (e) {
      console.warn('Error clearing WebGazer calibration data:', e);
    }
  }

  public async getCurrentPrediction(): Promise<{ x: number; y: number } | null> {
    try {
      const wg = (window as unknown as { webgazer?: any }).webgazer;
      if (wg && typeof wg.getCurrentPrediction === 'function') {
        const pred = await wg.getCurrentPrediction();
        if (pred && typeof pred.x === 'number' && typeof pred.y === 'number') {
          return { x: pred.x, y: pred.y };
        }
      }
    } catch (e) {
      // ignore
    }
    return null;
  }

  public get isActive() { return this.isCameraActive; }
  public get isFallback() { return this.isMouseFallback; }
}

export const gazeTracker = new WebGazerService();
