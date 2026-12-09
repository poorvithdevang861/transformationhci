export const HINT_CFG = {
  DOWN: 0.78,
  UP: 1.44,
  ROT: 90,
  SHEAR: 0.6,
  R: 16,
  W: 152,
  MARGIN: 4,
} as const;

export const SHEET_CFG = {
  W: 727,
  H: 723,
  S: 152,
  X: [15, 197, 379, 561] as const,
  TOP_Y: 15,
  BOT_Y: 377,
} as const;

export const HINT_COL: Record<string, string> = {
  red: '#e02020',
  green: '#0a8a2a',
  yellow: '#ffe600',
  blue: '#2f6bff',
  empty: 'none',
};

const poly = (n: number, r = 0): [number, number][] =>
  Array.from({ length: n }, (_, i) => {
    const a = r + (i * 2 * Math.PI) / n;
    return [Math.cos(a), Math.sin(a)];
  });

const W_ARM = 0.35;
const TOP = -Math.PI / 2;

export const HINT_SHAPES: Record<string, [number, number][]> = {
  circle: poly(40),
  ellipse: poly(40).map(([x, y]) => [x, y * 0.6]),
  triangle: poly(3, TOP),
  pentagon: poly(5, TOP),
  hexagon: poly(6),
  diamond: [
    [0, -1],
    [0.65, 0],
    [0, 1],
    [-0.65, 0],
  ],
  rectangle: [
    [-1, -0.6],
    [1, -0.6],
    [1, 0.6],
    [-1, 0.6],
  ],
  star: Array.from({ length: 10 }, (_, i) => {
    const a = TOP + (i * Math.PI) / 5;
    const r = i % 2 ? 0.45 : 1;
    return [r * Math.cos(a), r * Math.sin(a)];
  }),
  plus: [
    [-W_ARM, -1],
    [W_ARM, -1],
    [W_ARM, -W_ARM],
    [1, -W_ARM],
    [1, W_ARM],
    [W_ARM, W_ARM],
    [W_ARM, 1],
    [-W_ARM, 1],
    [-W_ARM, W_ARM],
    [-1, W_ARM],
    [-1, -W_ARM],
    [-W_ARM, -W_ARM],
  ],
  arrow: [
    [0, -1],
    [0.7, -0.2],
    [0.3, -0.2],
    [0.3, 1],
    [-0.3, 1],
    [-0.3, -0.2],
    [-0.7, -0.2],
  ],
  heart: Array.from({ length: 48 }, (_, i) => {
    const t = (i * Math.PI) / 24;
    return [
      (16 * Math.sin(t) ** 3) / 17,
      -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) - 2.5) / 17,
    ];
  }),
};

export const HINT_OPS = [
  'scale_down',
  'scale_up',
  'rotate_clockwise',
  'rotate_counterclockwise',
  'shear_horizontal',
  'shear_vertical',
  'reflect',
] as const;

export interface UploadedProblem {
  id: number;
  A: string[];
  C: string[];
  transforms: string[][];
  answer: number | null;
}

export interface ShapePose {
  x: number;
  y: number;
  L: [number, number, number, number];
  fill: string;
  scaleFactor: number;
}

export interface ShapeEngineTrace {
  shape: string;
  initial: ShapePose;
  history: { op: string; state: ShapePose }[];
  final: ShapePose;
  accumulatedScale: number;
}

export interface RenderedShapePath {
  d: string;
  transform: string;
  fill: string;
  strokeWidth: string;
}

const mul = (
  M: [number, number, number, number],
  L: [number, number, number, number]
): [number, number, number, number] => [
  M[0] * L[0] + M[1] * L[2],
  M[0] * L[1] + M[1] * L[3],
  M[2] * L[0] + M[3] * L[2],
  M[2] * L[1] + M[3] * L[3],
];

function computeTransformedBounds(
  shape: string,
  shapeCount: number,
  pose: ShapePose
): { minX: number; maxX: number; minY: number; maxY: number } {
  const R = HINT_CFG.R * Math.min(1, 2 / shapeCount);
  const pts = HINT_SHAPES[shape] || HINT_SHAPES.triangle;
  const L = pose.L;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [px, py] of pts) {
    const lx = px * R;
    const ly = py * R;
    const wx = L[0] * lx + L[1] * ly + pose.x;
    const wy = L[2] * lx + L[3] * ly + pose.y;
    if (wx < minX) minX = wx;
    if (wx > maxX) maxX = wx;
    if (wy < minY) minY = wy;
    if (wy > maxY) maxY = wy;
  }
  return { minX, maxX, minY, maxY };
}

/**
 * Nudges only (x, y) position to keep the shape inside [MARGIN, W - MARGIN]
 * without ever modifying the 2x2 transformation matrix L.
 */
export function nudgePoseToMargin(shape: string, shapeCount: number, pose: ShapePose): ShapePose {
  const { minX, maxX, minY, maxY } = computeTransformedBounds(shape, shapeCount, pose);
  const minBound = HINT_CFG.MARGIN;
  const maxBound = HINT_CFG.W - HINT_CFG.MARGIN;
  let dx = 0;
  let dy = 0;
  if (minX < minBound) dx += minBound - minX;
  else if (maxX > maxBound) dx -= maxX - maxBound;
  if (minY < minBound) dy += minBound - minY;
  else if (maxY > maxBound) dy -= maxY - maxBound;
  if (dx === 0 && dy === 0) return pose;
  return { ...pose, x: pose.x + dx, y: pose.y + dy };
}

export function stepPose(s: ShapePose, op: string, t: number): ShapePose {
  const n: ShapePose = { ...s, L: [...s.L] as [number, number, number, number] };
  const [name, arg] = op.replace(')', '').split('(');
  const rot = (deg: number) => {
    const a = (deg * t * Math.PI) / 180;
    const c = Math.cos(a);
    const k = Math.sin(a);
    n.L = mul([c, -k, k, c], s.L);
  };

  if (name === 'scale_down' || name === 'scale_up') {
    const f = (name === 'scale_down' ? HINT_CFG.DOWN : HINT_CFG.UP) ** t;
    n.L = s.L.map((v) => v * f) as [number, number, number, number];
    n.scaleFactor = s.scaleFactor * f;
  } else if (name === 'rotate_clockwise') {
    rot(HINT_CFG.ROT);
  } else if (name === 'rotate_counterclockwise') {
    rot(-HINT_CFG.ROT);
  } else if (name === 'rotate_45') {
    rot(45);
  } else if (name === 'shear_horizontal') {
    n.L = mul([1, HINT_CFG.SHEAR * t, 0, 1], s.L);
  } else if (name === 'shear_vertical') {
    n.L = mul([1, 0, HINT_CFG.SHEAR * t, 1], s.L);
  } else if (name === 'reflect') {
    n.L = mul([1, 0, 0, 1 - 2 * t], s.L);
    n.y = s.y + (HINT_CFG.W - 2 * s.y) * t;
  } else if (name === 'fill') {
    if (t >= 0.5 && arg && HINT_COL[arg] !== undefined) {
      n.fill = HINT_COL[arg];
    }
  }
  return n;
}

export const hintEase = (t: number): number => t * t * (3 - 2 * t);

export function initialPose(idx: number, n: number): ShapePose {
  return {
    x: ((idx + 0.5) / n) * HINT_CFG.W,
    y: 0.78 * HINT_CFG.W,
    L: [1, 0, 0, 1],
    fill: 'none',
    scaleFactor: 1,
  };
}

export function computePose(idx: number, n: number, ops: string[], p: number): ShapePose {
  let s = initialPose(idx, n);
  for (let i = 0; i < ops.length; i++) {
    if (p >= i + 1) {
      s = stepPose(s, ops[i], 1);
    } else {
      if (p > i) s = stepPose(s, ops[i], hintEase(p - i));
      break;
    }
  }
  return s;
}

/**
 * Shared transformation engine exposing initial state, step-by-step history,
 * final state, and accumulated scale factor for every shape.
 */
export function runTransformationEngine(shapes: string[], transforms: string[][]): ShapeEngineTrace[] {
  return shapes.map((shape, idx) => {
    const ops = transforms.map((t) => t[idx]);
    const init = nudgePoseToMargin(shape, shapes.length, initialPose(idx, shapes.length));
    let cur = initialPose(idx, shapes.length);
    const history: { op: string; state: ShapePose }[] = [];
    for (const op of ops) {
      cur = stepPose(cur, op, 1);
      history.push({ op, state: nudgePoseToMargin(shape, shapes.length, cur) });
    }
    const final = nudgePoseToMargin(shape, shapes.length, cur);
    return {
      shape,
      initial: init,
      history,
      final,
      accumulatedScale: cur.scaleFactor,
    };
  });
}

export function buildPanelShapes(shapes: string[], transforms: string[][], p: number): RenderedShapePath[] {
  return shapes.map((sh, i) => {
    const ops = transforms.map((t) => t[i]);
    const rawPose = computePose(i, shapes.length, ops, p);
    const s = nudgePoseToMargin(sh, shapes.length, rawPose);
    const R = HINT_CFG.R * Math.min(1, 2 / shapes.length);
    const L = s.L;
    const pts = HINT_SHAPES[sh] || HINT_SHAPES.triangle;
    const d = pts.map(([x, y], k) => `${k ? 'L' : 'M'}${(x * R).toFixed(1)} ${(y * R).toFixed(1)}`).join('') + 'Z';
    const det = Math.abs(L[0] * L[3] - L[1] * L[2]) || 1;
    const strokeWidth = (1.5 / Math.sqrt(det)).toFixed(2);
    return {
      d,
      transform: `matrix(${L[0]} ${L[2]} ${L[1]} ${L[3]} ${s.x} ${s.y})`,
      fill: s.fill,
      strokeWidth,
    };
  });
}

export function netScale(transforms: string[][], shapeIdx: number): number {
  return transforms.reduce(
    (acc, t) => acc * (t[shapeIdx] === 'scale_down' ? HINT_CFG.DOWN : t[shapeIdx] === 'scale_up' ? HINT_CFG.UP : 1),
    1
  );
}

/**
 * Pure-JS 152x152 scanline polygon rasterizer for deterministic pairwise pixel comparison.
 */
function parseTransformMatrix(t: string): [number, number, number, number, number, number] {
  const m = t.match(/matrix\(([^)]+)\)/);
  if (!m) return [1, 0, 0, 1, 0, 0];
  const nums = m[1].trim().split(/\s+/).map(Number);
  return [nums[0], nums[2], nums[1], nums[3], nums[4], nums[5]];
}

function pointInPoly(px: number, py: number, polyPts: [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = polyPts.length - 1; i < polyPts.length; j = i++) {
    const xi = polyPts[i][0];
    const yi = polyPts[i][1];
    const xj = polyPts[j][0];
    const yj = polyPts[j][1];
    const intersect = yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi || 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function distToSegmentSq(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return (px - x1) ** 2 + (py - y1) ** 2;
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return (px - (x1 + t * dx)) ** 2 + (py - (y1 + t * dy)) ** 2;
}

export function rasterizePanel(shapes: RenderedShapePath[]): Uint8Array {
  const W = HINT_CFG.W;
  const buf = new Uint8Array(W * W * 3);
  buf.fill(255); // white background

  for (const s of shapes) {
    const coords = s.d
      .replace(/^M/, '')
      .replace(/Z$/, '')
      .split('L')
      .map((pair) => pair.trim().split(/\s+/).map(Number) as [number, number]);
    const [a, b, c, d, e, f] = parseTransformMatrix(s.transform);
    const worldPts = coords.map(([x, y]) => [a * x + b * y + e, c * x + d * y + f] as [number, number]);

    let fillRgb: [number, number, number] | null = null;
    if (s.fill && s.fill !== 'none' && s.fill.startsWith('#') && s.fill.length === 7) {
      fillRgb = [
        parseInt(s.fill.slice(1, 3), 16),
        parseInt(s.fill.slice(3, 5), 16),
        parseInt(s.fill.slice(5, 7), 16),
      ];
    }

    for (let y = 0; y < W; y++) {
      for (let x = 0; x < W; x++) {
        const px = x + 0.5;
        const py = y + 0.5;
        let onEdge = false;
        for (let i = 0; i < worldPts.length; i++) {
          const p1 = worldPts[i];
          const p2 = worldPts[(i + 1) % worldPts.length];
          if (distToSegmentSq(px, py, p1[0], p1[1], p2[0], p2[1]) <= 1.1) {
            onEdge = true;
            break;
          }
        }
        const idx = (y * W + x) * 3;
        if (onEdge) {
          buf[idx] = 17;
          buf[idx + 1] = 17;
          buf[idx + 2] = 17;
        } else if (fillRgb && pointInPoly(px, py, worldPts)) {
          buf[idx] = fillRgb[0];
          buf[idx + 1] = fillRgb[1];
          buf[idx + 2] = fillRgb[2];
        }
      }
    }
  }
  return buf;
}

export function pixelDiffRatio(a: Uint8Array, b: Uint8Array): number {
  const totalPixels = a.length / 3;
  let diff = 0;
  for (let i = 0; i < a.length; i += 3) {
    if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 30) {
      diff++;
    }
  }
  return diff / totalPixels;
}

export interface ParseValidationResult {
  out: UploadedProblem[];
  errs: string[];
}

export function parseQuestionsText(txt: string): ParseValidationResult {
  const out: UploadedProblem[] = [];
  const errs: string[] = [];

  const lines = txt.split(/\r?\n/);
  lines.forEach((line, lineIdx) => {
    if (!line.trim()) return;
    const lineNum = lineIdx + 1;
    const m = line.match(/^Problem\s+(\d+):\s*(.*)$/i);
    if (!m) {
      errs.push(`Line ${lineNum}: Cannot read line "${line.slice(0, 60)}"`);
      return;
    }
    const id = +m[1];
    const f: Record<string, string[]> = {};
    for (const g of m[2].matchAll(/(\w+)=\((.*?)\)(?=\s*,\s*\w+=\(|\s*$)/g)) {
      f[g[1]] = g[2].split(/,(?![^()]*\))/).map((s) => s.trim());
    }

    const bad: string[] = [];
    for (const k of ['A', 'C']) {
      (f[k] || []).forEach((s) => {
        if (!HINT_SHAPES[s]) bad.push(`${k}: unknown shape "${s}"`);
      });
    }
    if (!f.A || !f.C) bad.push('A or C missing');
    else if (f.A.length !== f.C.length) bad.push('A and C need the same number of shapes');

    const ks = Object.keys(f)
      .filter((k) => /^transform\d+$/.test(k))
      .sort((a, b) => Number(a.slice(9)) - Number(b.slice(9)));
    const tr = ks.map((k) => f[k]);
    if (!tr.length) bad.push('no transforms found');

    tr.forEach((t, i) => {
      if (f.A && t.length !== f.A.length) {
        bad.push(`${ks[i]}: needs ${f.A.length} items, one per shape`);
      }
      t.forEach((o) => {
        const n = o.split('(')[0];
        const okFill = n === 'fill' && HINT_COL[o.slice(5, -1)] !== undefined;
        if (!HINT_OPS.includes(n as (typeof HINT_OPS)[number]) && !okFill) {
          bad.push(`${ks[i]}: bad op "${o}"`);
        }
      });
    });

    if (bad.length) errs.push(`Line ${lineNum} (Problem ${id}): ` + bad.join('; '));
    else out.push({ id, A: f.A, C: f.C, transforms: tr, answer: null });
  });

  return { out, errs };
}

export function parseQuestionsAndAnswers(
  questionsText: string,
  answersText: string
): { items: UploadedProblem[]; warnings: string[] } {
  const { out, errs } = parseQuestionsText(questionsText);
  const ans = answersText
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);

  out.forEach((q, i) => {
    const parsed = Number(ans[i]);
    q.answer = Number.isInteger(parsed) && parsed >= 1 && parsed <= 4 ? parsed : null;
  });

  const warnings = [...errs];
  if (ans.length !== out.length + errs.length) {
    warnings.push(`Count mismatch: ${out.length + errs.length} problems, ${ans.length} answers.`);
  }
  ans.forEach((a, i) => {
    if (!/^[1-4]$/.test(a)) {
      warnings.push(`Answer line ${i + 1} is "${a}", expected 1 to 4.`);
    }
  });

  return { items: out, warnings };
}

function mutateOp(op: string, variant: number): string {
  const flipMap: Record<string, string> = {
    scale_down: 'scale_up',
    scale_up: 'scale_down',
    rotate_clockwise: 'rotate_counterclockwise',
    rotate_counterclockwise: 'rotate_clockwise',
    shear_horizontal: 'shear_vertical',
    shear_vertical: 'shear_horizontal',
    reflect: 'rotate_clockwise',
  };
  if (op.startsWith('fill(')) {
    const cols = ['red', 'green', 'yellow', 'blue', 'empty'];
    const cur = op.slice(5, -1);
    const idx = cols.indexOf(cur);
    return `fill(${cols[(Math.max(0, idx) + variant + 1) % cols.length]})`;
  }
  return flipMap[op] || 'scale_up';
}

/**
 * Generates 4 visually distinct candidate SVG shape arrays for an uploaded problem's D options.
 * Rasterizes candidates and enforces minimum pairwise pixel difference > 4% of the 152x152 panel.
 */
export function buildUploadedCandidateOptions(problem: UploadedProblem): RenderedShapePath[][] {
  const N = problem.transforms.length;
  const correctIdx = problem.answer && problem.answer >= 1 && problem.answer <= 4 ? problem.answer - 1 : 0;
  const correctShapes = buildPanelShapes(problem.C, problem.transforms, N);
  const selectedRasters: Uint8Array[] = [rasterizePanel(correctShapes)];

  const candidates: { shapes: string[]; transforms: string[][] }[] = [];
  const rows = problem.transforms.length;
  const cols = problem.transforms[0]?.length || 1;

  // 1. Swapped shape positions in C
  if (cols >= 2) {
    candidates.push({ shapes: [...problem.C].reverse(), transforms: problem.transforms });
    const swappedTr = problem.transforms.map((r) => [...r]);
    for (let r = 0; r < rows; r++) {
      const tmp = swappedTr[r][0];
      swappedTr[r][0] = swappedTr[r][1];
      swappedTr[r][1] = tmp;
    }
    candidates.push({ shapes: problem.C, transforms: swappedTr });
  }

  // 2. Controlled op errors (wrong scale, extra 45/90 deg rot, wrong shear, wrong reflect, wrong fill)
  for (let variant = 0; variant < 4; variant++) {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cloned = problem.transforms.map((row) => [...row]);
        cloned[r][c] = mutateOp(cloned[r][c], variant);
        candidates.push({ shapes: problem.C, transforms: cloned });
      }
    }
  }

  // 3. Extra 45-degree rotation / scale / fill fallbacks
  const extraFallbacks = [
    ['rotate_45', 'fill(blue)'],
    ['scale_up', 'fill(red)'],
    ['scale_down', 'fill(yellow)'],
    ['reflect', 'fill(green)'],
  ];
  for (const [op0, fillOp] of extraFallbacks) {
    const cloned = problem.transforms.map((row) => [...row]);
    if (cloned.length > 0) {
      cloned[0][0] = op0;
      cloned[cloned.length - 1][0] = fillOp;
      candidates.push({ shapes: problem.C, transforms: cloned });
    }
  }

  // 4. Wrong shape fallback (swap one shape in C with an unused shape)
  const altShapes = ['heart', 'arrow', 'triangle', 'star', 'pentagon', 'diamond', 'ellipse', 'rectangle', 'hexagon'];
  for (const alt of altShapes) {
    if (!problem.C.includes(alt)) {
      const nextC = [...problem.C];
      nextC[0] = alt;
      candidates.push({ shapes: nextC, transforms: problem.transforms });
    }
  }
  // 5. Multi-change fallback (wrong shape + fill color + scale_up) to guarantee >4% pixel difference
  for (const fc of ['red', 'green', 'yellow', 'blue']) {
    for (const alt of altShapes) {
      if (!problem.C.includes(alt)) {
        const nextC = [...problem.C];
        nextC[0] = alt;
        const cloned = problem.transforms.map((row) => [...row]);
        if (cloned.length > 0) {
          cloned[0][0] = 'scale_up';
          if (cloned[0].length > 1) cloned[0][1] = 'scale_up';
          cloned[cloned.length - 1] = cloned[cloned.length - 1].map(() => `fill(${fc})`);
        }
        candidates.push({ shapes: nextC, transforms: cloned });
      }
    }
  }

  const distractors: RenderedShapePath[][] = [];
  for (const cand of candidates) {
    if (distractors.length >= 3) break;
    const rendered = buildPanelShapes(cand.shapes, cand.transforms, N);
    const raster = rasterizePanel(rendered);
    const distinctFromAll = selectedRasters.every((prev) => pixelDiffRatio(prev, raster) > 0.04);
    if (distinctFromAll) {
      selectedRasters.push(raster);
      distractors.push(rendered);
    }
  }

  while (distractors.length < 3) {
    distractors.push(buildPanelShapes(problem.C, problem.transforms, Math.max(0, N - 1)));
  }

  let dIdx = 0;
  return [0, 1, 2, 3].map((optIdx) => (optIdx === correctIdx ? correctShapes : distractors[dIdx++]));
}

function renderPanelGroupSvg(shapes: RenderedShapePath[], x: number, y: number, size: number, withBorder = true): string {
  const scale = (size / HINT_CFG.W).toFixed(6);
  const paths = shapes
    .map(
      (s) =>
        `<path d="${s.d}" transform="${s.transform}" fill="${s.fill}" stroke="#111" stroke-width="${s.strokeWidth}" stroke-linejoin="round"/>`
    )
    .join('');
  const border = withBorder
    ? `<rect x="0.5" y="0.5" width="${HINT_CFG.W - 1}" height="${HINT_CFG.W - 1}" fill="#ffffff" stroke="#222222" stroke-width="1"/>`
    : '';
  return `<g transform="translate(${x} ${y}) scale(${scale})">${border}${paths}</g>`;
}

/**
 * Generates a 727x723 SVG sheet matching the 2x4 puzzle layout:
 * X: 15, 197, 379, 561; Y: 15 and 377; Panel: 152x152 px.
 */
export function buildProblemSheetSvg(problem: UploadedProblem): string {
  const { W, H, S, X, TOP_Y, BOT_Y } = SHEET_CFG;
  const N = problem.transforms.length;

  const panelA = buildPanelShapes(problem.A, problem.transforms, 0);
  const panelB = buildPanelShapes(problem.A, problem.transforms, N);
  const panelC = buildPanelShapes(problem.C, problem.transforms, 0);
  const options = buildUploadedCandidateOptions(problem);

  const topLabels = ['A', 'B', 'C', 'D'];
  const botLabels = ['1', '2', '3', '4'];

  const topRow = [
    renderPanelGroupSvg(panelA, X[0], TOP_Y, S, true),
    renderPanelGroupSvg(panelB, X[1], TOP_Y, S, true),
    renderPanelGroupSvg(panelC, X[2], TOP_Y, S, true),
    `<text x="${X[3] + S / 2}" y="${TOP_Y + S / 2 + 22}" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="64" fill="#111111">?</text>`,
  ].join('');

  const topText = topLabels
    .map(
      (lbl, i) =>
        `<text x="${X[i] + S / 2}" y="${TOP_Y + S + 95}" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="24" fill="#111111">${lbl}</text>`
    )
    .join('');

  const botRow = options.map((optShapes, i) => renderPanelGroupSvg(optShapes, X[i], BOT_Y, S, true)).join('');

  const botText = botLabels
    .map(
      (lbl, i) =>
        `<text x="${X[i] + S / 2}" y="${BOT_Y + S + 95}" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="24" fill="#111111">${lbl}</text>`
    )
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#ffffff"/>${topRow}${topText}${botRow}${botText}</svg>`;
}

export async function downloadProblemSheetPng(problem: UploadedProblem, filename?: string): Promise<void> {
  const svg = buildProblemSheetSvg(problem);
  const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = url;
    });

    const scale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = SHEET_CFG.W * scale;
    canvas.height = SHEET_CFG.H * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.scale(scale, scale);
    ctx.drawImage(img, 0, 0);

    const pngBlob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!pngBlob) return;

    const pngUrl = URL.createObjectURL(pngBlob);
    const a = document.createElement('a');
    a.href = pngUrl;
    a.download = filename || `problem_${problem.id}.png`;
    a.click();
    URL.revokeObjectURL(pngUrl);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export const DEFAULT_4_TRANSFORM_QUESTIONS_TXT = `Problem 1: A=(pentagon,triangle), C=(ellipse,diamond), transform1=(scale_down,reflect), transform2=(reflect,rotate_clockwise), transform3=(rotate_counterclockwise,scale_down), transform4=(fill(red),fill(blue))
Problem 2: A=(star,ellipse), C=(pentagon,triangle), transform1=(rotate_clockwise,reflect), transform2=(reflect,scale_up), transform3=(scale_down,rotate_clockwise), transform4=(fill(red),fill(yellow))
Problem 3: A=(pentagon,rectangle), C=(star,arrow), transform1=(scale_down,reflect), transform2=(reflect,rotate_clockwise), transform3=(rotate_counterclockwise,scale_down), transform4=(fill(empty),fill(yellow))
Problem 4: A=(hexagon,diamond), C=(rectangle,arrow), transform1=(scale_down,reflect), transform2=(reflect,rotate_clockwise), transform3=(rotate_counterclockwise,scale_down), transform4=(fill(empty),fill(yellow))
Problem 5: A=(star,diamond), C=(rectangle,ellipse), transform1=(reflect,scale_up), transform2=(rotate_clockwise,reflect), transform3=(scale_up,rotate_clockwise), transform4=(fill(yellow),fill(green))
Problem 6: A=(triangle,star), C=(arrow,pentagon), transform1=(rotate_clockwise,reflect), transform2=(reflect,scale_up), transform3=(scale_up,rotate_clockwise), transform4=(fill(empty),fill(red))
Problem 7: A=(rectangle,hexagon), C=(arrow,diamond), transform1=(rotate_counterclockwise,reflect), transform2=(scale_up,rotate_counterclockwise), transform3=(reflect,scale_down), transform4=(fill(yellow),fill(empty))
Problem 8: A=(pentagon,arrow), C=(ellipse,triangle), transform1=(reflect,scale_down), transform2=(scale_down,rotate_clockwise), transform3=(rotate_clockwise,reflect), transform4=(fill(yellow),fill(blue))
Problem 9: A=(arrow,triangle), C=(pentagon,rectangle), transform1=(rotate_counterclockwise,reflect), transform2=(reflect,scale_down), transform3=(scale_down,rotate_counterclockwise), transform4=(fill(red),fill(empty))
Problem 10: A=(hexagon,heart), C=(ellipse,triangle), transform1=(reflect,scale_down), transform2=(scale_down,rotate_counterclockwise), transform3=(rotate_counterclockwise,reflect), transform4=(fill(empty),fill(blue))`;

export const DEFAULT_4_TRANSFORM_ANSWERS_TXT = `2
4
2
2
3
1
3
4
1
1`;

export const DEFAULT_3_TRANSFORM_QUESTIONS_TXT = `Problem 1: A=(arrow,ellipse), C=(diamond,heart), transform1=(scale_up,reflect), transform2=(reflect,shear_horizontal), transform3=(fill(yellow),fill(green))
Problem 2: A=(diamond,triangle), C=(heart,hexagon), transform1=(shear_vertical,scale_up), transform2=(scale_down,reflect), transform3=(fill(yellow),fill(empty))
Problem 3: A=(arrow,pentagon), C=(hexagon,ellipse), transform1=(reflect,shear_horizontal), transform2=(rotate_clockwise,reflect), transform3=(fill(blue),fill(green))
Problem 4: A=(hexagon,arrow), C=(star,pentagon), transform1=(scale_up,reflect), transform2=(reflect,shear_vertical), transform3=(fill(blue),fill(yellow))
Problem 5: A=(hexagon,rectangle), C=(heart,ellipse), transform1=(scale_down,rotate_clockwise), transform2=(rotate_counterclockwise,reflect), transform3=(fill(green),fill(yellow))`;

export const DEFAULT_3_TRANSFORM_ANSWERS_TXT = `4
1
3
1
2`;

export const SAMPLE_QUESTIONS_TXT = DEFAULT_4_TRANSFORM_QUESTIONS_TXT;
export const SAMPLE_ANSWERS_TXT = DEFAULT_4_TRANSFORM_ANSWERS_TXT;
