/**
 * Boundary-aware gaze -> AOI assignment (pure functions, no DOM).
 *
 * Webcam gaze is only accurate to roughly 100-200 px, but the study's AOIs (figures A-D,
 * answer choices, hint panel) are separated by small gaps. A strict "which element is under
 * this exact pixel" test therefore throws away every sample that lands in a gap or a few px
 * past an edge, and flickers between neighbours when gaze sits on a border.
 *
 * Rules, in order:
 *  1. Inside one or more AOI rects  -> the smallest (most specific) one.
 *  2. Otherwise, the nearest AOI rect whose edge is within `tolerancePx` -> that AOI ("snapped").
 *  3. Otherwise -> OUTSIDE_REGION.
 *  Hysteresis: when gaze is within a hair of the previously-assigned AOI and only just inside
 *  a different one, it stays with the previous AOI, so border jitter doesn't create fake
 *  A->B->A fixation switches.
 */
export interface AoiRect {
  key: string;
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface AoiHit {
  key: string;
  /** false when the point was outside every rect and was snapped to the nearest one */
  exact: boolean;
  /** distance (px) from the point to the chosen rect's edge (0 when inside) */
  dist: number;
}

export const OUTSIDE = 'OUTSIDE_REGION';

const area = (r: AoiRect) => Math.max(0, r.right - r.left) * Math.max(0, r.bottom - r.top);

/** Distance from a point to a rect (0 if inside). */
export function distToRect(x: number, y: number, r: AoiRect): number {
  const dx = Math.max(r.left - x, 0, x - r.right);
  const dy = Math.max(0, r.top - y, y - r.bottom);
  return Math.hypot(dx, dy);
}

/** How far inside a rect the point is (distance to the nearest edge); 0 on/outside the border. */
function depthInside(x: number, y: number, r: AoiRect): number {
  return Math.max(0, Math.min(x - r.left, r.right - x, y - r.top, r.bottom - y));
}

export function classifyGaze(
  x: number,
  y: number,
  rects: AoiRect[],
  tolerancePx: number,
  prevKey?: string
): AoiHit {
  let inside: AoiRect | null = null;
  let nearest: AoiRect | null = null;
  let nearestD = Infinity;
  let prevD = Infinity;

  for (const r of rects) {
    const d = distToRect(x, y, r);
    if (d === 0) {
      if (!inside || area(r) < area(inside)) inside = r;
    }
    if (d < nearestD || (d === nearestD && nearest && area(r) < area(nearest))) {
      nearestD = d;
      nearest = r;
    }
    if (r.key === prevKey && d < prevD) prevD = d;
  }

  if (inside) {
    if (
      prevKey &&
      prevKey !== inside.key &&
      prevD <= tolerancePx * 0.25 &&
      depthInside(x, y, inside) <= tolerancePx * 0.25
    ) {
      return { key: prevKey, exact: prevD === 0, dist: prevD };
    }
    return { key: inside.key, exact: true, dist: 0 };
  }

  if (nearest && nearestD <= tolerancePx) {
    // In a gap between two AOIs, stay with the previous one unless the other is clearly closer.
    if (prevKey && prevKey !== nearest.key && prevD <= tolerancePx && prevD <= nearestD + tolerancePx * 0.25) {
      return { key: prevKey, exact: false, dist: Math.round(prevD) };
    }
    return { key: nearest.key, exact: false, dist: Math.round(nearestD) };
  }
  return { key: OUTSIDE, exact: false, dist: Math.round(nearestD === Infinity ? 0 : nearestD) };
}

/** Snap tolerance derived from the participant's measured calibration error. */
export function toleranceFromError(meanErrorPx?: number | null): number {
  if (!meanErrorPx || meanErrorPx <= 0) return 40;
  return Math.round(Math.min(90, Math.max(24, meanErrorPx * 0.5)));
}
