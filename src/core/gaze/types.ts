export interface GazePoint {
  t: number;
  x: number;
  y: number;
  target?: string;
  /** 1 when this sample was outside every AOI rect and snapped to the nearest one (within tolerance) */
  snap?: 1;
}

export interface Fixation {
  id: number;
  t: number;
  x: number;
  y: number;
  duration: number;
  target?: string;
}

export interface AoiMetric {
  name: string;
  dwellTimeMs: number;
  fixationsCount: number;
  pctTotal: number;
  ttffMs?: number | null;
}

export interface BoundaryRect {
  x: number;
  y: number;
  w: number;
  h: number;
  key: string;
  name: string;
  color: string;
  tag: string;
}

export interface GazeQualityStats {
  sampleRateHz: number;
  droppedFrames: number;
  offscreenSamples: number;
  validPct: number;
  snappedPct: number;
  aoiTolerancePx: number;
}

export interface GazeSessionResult {
  samples: GazePoint[];
  fixations: Fixation[];
  aoiMetrics: Record<string, AoiMetric>;
  boundaries: Record<string, BoundaryRect>;
  durationMs: number;
  gazeQuality?: GazeQualityStats;
}

export interface CalibrationPoint {
  x: number; // percentage 0..100
  y: number; // percentage 0..100
  clicksNeeded: number;
  clicksCount: number;
  done: boolean;
}
