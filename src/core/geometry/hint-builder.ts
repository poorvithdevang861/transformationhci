export const HINT_CFG = {
  DOWN: 0.78,
  UP: 1.44,
  ROT: 90,
  SHEAR: 0.6,
  R: 20,
  W: 152,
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
  } else if (name === 'rotate_clockwise') {
    rot(HINT_CFG.ROT);
  } else if (name === 'rotate_counterclockwise') {
    rot(-HINT_CFG.ROT);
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

export function computePose(idx: number, n: number, ops: string[], p: number): ShapePose {
  let s: ShapePose = {
    x: ((idx + 0.5) / n) * HINT_CFG.W,
    y: 0.78 * HINT_CFG.W,
    L: [1, 0, 0, 1],
    fill: 'none',
  };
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

export function buildPanelShapes(shapes: string[], transforms: string[][], p: number): RenderedShapePath[] {
  return shapes.map((sh, i) => {
    const ops = transforms.map((t) => t[i]);
    const s = computePose(i, shapes.length, ops, p);
    const R = HINT_CFG.R * Math.min(1, 2 / shapes.length);
    const L = s.L;
    const pts = HINT_SHAPES[sh] || HINT_SHAPES.circle;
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

export function parseQuestionsText(txt: string): { out: UploadedProblem[]; errs: string[] } {
  const out: UploadedProblem[] = [];
  const errs: string[] = [];

  for (const line of txt.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const m = line.match(/^Problem\s+(\d+):\s*(.*)$/i);
    if (!m) {
      errs.push('Cannot read line: ' + line.slice(0, 60));
      continue;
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

    if (bad.length) errs.push(`Problem ${id}: ` + bad.join('; '));
    else out.push({ id, A: f.A, C: f.C, transforms: tr, answer: null });
  }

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

function panelSignature(shapes: RenderedShapePath[]): string {
  return shapes.map((s) => `${s.d}|${s.transform}|${s.fill}`).join(';');
}

/**
 * Generates 4 visually distinct candidate SVG shape arrays for an uploaded problem's D options.
 * Places the exact target D at (answer - 1) and creates 3 deterministic, deduplicated distractors.
 */
export function buildUploadedCandidateOptions(problem: UploadedProblem): RenderedShapePath[][] {
  const N = problem.transforms.length;
  const correctIdx = problem.answer && problem.answer >= 1 && problem.answer <= 4 ? problem.answer - 1 : 0;
  const correctShapes = buildPanelShapes(problem.C, problem.transforms, N);
  const seen = new Set<string>([panelSignature(correctShapes)]);

  const candidateTransforms: string[][][] = [];
  const rows = problem.transforms.length;
  const cols = problem.transforms[0]?.length || 1;

  // Strategy 1: swap transforms between shape 0 and shape 1
  if (cols >= 2) {
    const swapped = problem.transforms.map((r) => [...r]);
    for (let r = 0; r < rows; r++) {
      const tmp = swapped[r][0];
      swapped[r][0] = swapped[r][1];
      swapped[r][1] = tmp;
    }
    candidateTransforms.push(swapped);
  }

  // Strategy 2: mutate individual ops across rows & columns
  for (let variant = 0; variant < 4; variant++) {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cloned = problem.transforms.map((row) => [...row]);
        cloned[r][c] = mutateOp(cloned[r][c], variant);
        candidateTransforms.push(cloned);
      }
    }
  }

  // Strategy 3: scale/fill fallback mutations to guarantee uniqueness
  const fallbacks = ['scale_up', 'scale_down', 'fill(blue)', 'fill(red)', 'fill(green)', 'fill(yellow)'];
  for (const fb of fallbacks) {
    const cloned = problem.transforms.map((row) => [...row]);
    if (cloned.length > 0) {
      cloned[0][0] = fb;
      candidateTransforms.push(cloned);
    }
  }

  const distractors: RenderedShapePath[][] = [];
  for (const tr of candidateTransforms) {
    if (distractors.length >= 3) break;
    const rendered = buildPanelShapes(problem.C, tr, N);
    const sig = panelSignature(rendered);
    if (!seen.has(sig)) {
      seen.add(sig);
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
 * Generates a 727x723 SVG sheet matching the 2x4 puzzle layout (A, B, C, ? on top; Options 1-4 on bottom).
 */
export function buildProblemSheetSvg(problem: UploadedProblem): string {
  const W = 727;
  const H = 723;
  const S = 147;
  const xs = [17, 199, 381, 563];
  const topY = 17;
  const botY = 378;
  const N = problem.transforms.length;

  const panelA = buildPanelShapes(problem.A, problem.transforms, 0);
  const panelB = buildPanelShapes(problem.A, problem.transforms, N);
  const panelC = buildPanelShapes(problem.C, problem.transforms, 0);
  const options = buildUploadedCandidateOptions(problem);

  const topLabels = ['A', 'B', 'C', 'D'];
  const botLabels = ['1', '2', '3', '4'];

  const topRow = [
    renderPanelGroupSvg(panelA, xs[0], topY, S, true),
    renderPanelGroupSvg(panelB, xs[1], topY, S, true),
    renderPanelGroupSvg(panelC, xs[2], topY, S, true),
    `<text x="${xs[3] + S / 2}" y="${topY + S / 2 + 22}" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="64" fill="#111111">?</text>`,
  ].join('');

  const topText = topLabels
    .map(
      (lbl, i) =>
        `<text x="${xs[i] + S / 2}" y="${topY + S + 95}" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="24" fill="#111111">${lbl}</text>`
    )
    .join('');

  const botRow = options.map((optShapes, i) => renderPanelGroupSvg(optShapes, xs[i], botY, S, true)).join('');

  const botText = botLabels
    .map(
      (lbl, i) =>
        `<text x="${xs[i] + S / 2}" y="${botY + S + 95}" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="24" fill="#111111">${lbl}</text>`
    )
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#ffffff"/>${topRow}${topText}${botRow}${botText}</svg>`;
}

/**
 * Renders the 727x723 puzzle sheet SVG to a crisp PNG and triggers browser download.
 */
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

    const scale = 2; // 2x HiDPI crispness (1454x1446)
    const canvas = document.createElement('canvas');
    canvas.width = 727 * scale;
    canvas.height = 723 * scale;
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

export const DEFAULT_4_TRANSFORM_QUESTIONS_TXT = `Problem 1: A=(heart,circle), C=(plus,diamond), transform1=(shear_horizontal,reflect), transform2=(scale_down,rotate_clockwise), transform3=(reflect,scale_down), transform4=(fill(green),fill(yellow))
Problem 2: A=(hexagon,star), C=(pentagon,triangle), transform1=(shear_vertical,rotate_counterclockwise), transform2=(reflect,scale_up), transform3=(rotate_counterclockwise,shear_vertical), transform4=(fill(empty),fill(yellow))
Problem 3: A=(ellipse,circle), C=(hexagon,plus), transform1=(reflect,rotate_counterclockwise), transform2=(scale_down,reflect), transform3=(reflect,rotate_counterclockwise), transform4=(fill(red),fill(red))
Problem 4: A=(triangle,pentagon), C=(plus,arrow), transform1=(reflect,rotate_clockwise), transform2=(rotate_clockwise,reflect), transform3=(reflect,shear_vertical), transform4=(fill(empty),fill(yellow))
Problem 5: A=(circle,ellipse), C=(arrow,rectangle), transform1=(reflect,shear_horizontal), transform2=(rotate_counterclockwise,rotate_clockwise), transform3=(reflect,scale_up), transform4=(fill(red),fill(red))
Problem 6: A=(plus,hexagon), C=(circle,heart), transform1=(scale_up,rotate_clockwise), transform2=(rotate_counterclockwise,shear_vertical), transform3=(scale_down,reflect), transform4=(fill(red),fill(empty))
Problem 7: A=(arrow,circle), C=(heart,pentagon), transform1=(rotate_clockwise,rotate_counterclockwise), transform2=(rotate_clockwise,scale_down), transform3=(shear_horizontal,scale_down), transform4=(fill(empty),fill(green))
Problem 8: A=(plus,hexagon), C=(arrow,pentagon), transform1=(scale_down,shear_vertical), transform2=(shear_horizontal,scale_up), transform3=(rotate_counterclockwise,shear_horizontal), transform4=(fill(green),fill(empty))
Problem 9: A=(plus,pentagon), C=(heart,triangle), transform1=(scale_up,shear_horizontal), transform2=(reflect,shear_vertical), transform3=(reflect,shear_vertical), transform4=(fill(green),fill(empty))
Problem 10: A=(heart,star), C=(circle,diamond), transform1=(reflect,scale_down), transform2=(scale_down,scale_up), transform3=(rotate_clockwise,scale_up), transform4=(fill(red),fill(empty))`;

export const DEFAULT_4_TRANSFORM_ANSWERS_TXT = `1
4
4
1
1
3
4
3
1
3`;

export const DEFAULT_3_TRANSFORM_QUESTIONS_TXT = `Problem 1: A=(star,ellipse), C=(hexagon,triangle), transform1=(scale_up,shear_vertical), transform2=(scale_up,shear_horizontal), transform3=(fill(empty),fill(blue))
Problem 2: A=(hexagon,diamond), C=(plus,star), transform1=(shear_vertical,rotate_clockwise), transform2=(scale_down,reflect), transform3=(fill(yellow),fill(empty))
Problem 3: A=(diamond,hexagon), C=(heart,triangle), transform1=(shear_horizontal,scale_down), transform2=(rotate_counterclockwise,scale_down), transform3=(fill(red),fill(blue))
Problem 4: A=(plus,pentagon), C=(star,ellipse), transform1=(scale_up,rotate_counterclockwise), transform2=(shear_horizontal,rotate_clockwise), transform3=(fill(green),fill(green))
Problem 5: A=(circle,pentagon), C=(ellipse,rectangle), transform1=(shear_vertical,rotate_clockwise), transform2=(rotate_counterclockwise,reflect), transform3=(fill(blue),fill(yellow))`;

export const DEFAULT_3_TRANSFORM_ANSWERS_TXT = `2
4
3
3
2`;

export const SAMPLE_QUESTIONS_TXT = DEFAULT_4_TRANSFORM_QUESTIONS_TXT;
export const SAMPLE_ANSWERS_TXT = DEFAULT_4_TRANSFORM_ANSWERS_TXT;
