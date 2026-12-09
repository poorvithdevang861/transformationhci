#!/usr/bin/env node
/**
 * Deterministic Seeded Mental-Model Shape-Transformation Puzzle Generator
 * Generates Set 4T (10 questions, 4 steps) and Set 3T (5 questions, 3 steps)
 * with questions.txt, answers.txt, parsed.json, and 727x723 problem_N.png files.
 *
 * Usage: node scripts/generate-sets.mjs [--seed 20261209]
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { pathToFileURL } from 'node:url';

export const HINT_CFG = {
  DOWN: 0.78,
  UP: 1.44,
  ROT: 90,
  SHEAR: 0.6,
  R: 16,
  W: 152,
  MARGIN: 4,
};

export const SHEET_CFG = {
  W: 727,
  H: 723,
  S: 152,
  X: [15, 197, 379, 561],
  TOP_Y: 15,
  BOT_Y: 377,
};

export const HINT_COL = {
  red: '#e02020',
  green: '#0a8a2a',
  yellow: '#ffe600',
  blue: '#2f6bff',
  empty: 'none',
};

const poly = (n, r = 0) =>
  Array.from({ length: n }, (_, i) => {
    const a = r + (i * 2 * Math.PI) / n;
    return [Math.cos(a), Math.sin(a)];
  });

const W_ARM = 0.35;
const TOP = -Math.PI / 2;

export const HINT_SHAPES = {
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

// Supported shapes for question design (excludes circle and plus per spec)
const DESIGN_SHAPES = ['heart', 'arrow', 'triangle', 'star', 'pentagon', 'diamond', 'ellipse', 'rectangle', 'hexagon'];

const mul = (M, L) => [
  M[0] * L[0] + M[1] * L[2],
  M[0] * L[1] + M[1] * L[3],
  M[2] * L[0] + M[3] * L[2],
  M[2] * L[1] + M[3] * L[3],
];

export function initialPose(idx, n) {
  return {
    x: ((idx + 0.5) / n) * HINT_CFG.W,
    y: 0.78 * HINT_CFG.W,
    L: [1, 0, 0, 1],
    fill: 'none',
    scaleFactor: 1,
  };
}

export function stepPose(s, op, t = 1) {
  const n = { ...s, L: [...s.L] };
  const [name, arg] = op.replace(')', '').split('(');
  const rot = (deg) => {
    const a = (deg * t * Math.PI) / 180;
    const c = Math.cos(a);
    const k = Math.sin(a);
    n.L = mul([c, -k, k, c], s.L);
  };
  if (name === 'scale_down' || name === 'scale_up') {
    const f = (name === 'scale_down' ? HINT_CFG.DOWN : HINT_CFG.UP) ** t;
    n.L = s.L.map((v) => v * f);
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

export function computeBounds(shape, shapeCount, pose) {
  const R = HINT_CFG.R * Math.min(1, 2 / shapeCount);
  const pts = HINT_SHAPES[shape];
  const L = pose.L;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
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

export function nudgePoseToMargin(shape, shapeCount, pose) {
  const { minX, maxX, minY, maxY } = computeBounds(shape, shapeCount, pose);
  const minB = HINT_CFG.MARGIN;
  const maxB = HINT_CFG.W - HINT_CFG.MARGIN;
  let dx = 0, dy = 0;
  if (minX < minB) dx += minB - minX;
  else if (maxX > maxB) dx -= maxX - maxB;
  if (minY < minB) dy += minB - minY;
  else if (maxY > maxB) dy -= maxY - maxB;
  if (dx === 0 && dy === 0) return pose;
  return { ...pose, x: pose.x + dx, y: pose.y + dy };
}

export function runEngine(shapes, transforms, stepsLimit = transforms.length) {
  return shapes.map((shape, idx) => {
    const init = nudgePoseToMargin(shape, shapes.length, initialPose(idx, shapes.length));
    let cur = initialPose(idx, shapes.length);
    for (let s = 0; s < stepsLimit; s++) {
      cur = stepPose(cur, transforms[s][idx], 1);
    }
    const final = nudgePoseToMargin(shape, shapes.length, cur);
    return { shape, initial: init, final, accumulatedScale: cur.scaleFactor };
  });
}

// Rasterizer for 152x152 panel
function pointInPoly(px, py, polyPts) {
  let inside = false;
  for (let i = 0, j = polyPts.length - 1; i < polyPts.length; j = i++) {
    const xi = polyPts[i][0], yi = polyPts[i][1];
    const xj = polyPts[j][0], yj = polyPts[j][1];
    if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi || 1e-9) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

function distToSegmentSq(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return (px - x1) ** 2 + (py - y1) ** 2;
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return (px - (x1 + t * dx)) ** 2 + (py - (y1 + t * dy)) ** 2;
}

export function rasterizePanelStates(shapes, states) {
  const W = HINT_CFG.W;
  const buf = new Uint8Array(W * W * 3);
  buf.fill(255);
  for (let sIdx = 0; sIdx < shapes.length; sIdx++) {
    const sh = shapes[sIdx];
    const pose = states[sIdx];
    const R = HINT_CFG.R * Math.min(1, 2 / shapes.length);
    const L = pose.L;
    const worldPts = HINT_SHAPES[sh].map(([px, py]) => {
      const lx = px * R, ly = py * R;
      return [L[0] * lx + L[1] * ly + pose.x, L[2] * lx + L[3] * ly + pose.y];
    });
    let fillRgb = null;
    if (pose.fill && pose.fill !== 'none' && pose.fill.startsWith('#')) {
      fillRgb = [
        parseInt(pose.fill.slice(1, 3), 16),
        parseInt(pose.fill.slice(3, 5), 16),
        parseInt(pose.fill.slice(5, 7), 16),
      ];
    }
    for (let y = 0; y < W; y++) {
      for (let x = 0; x < W; x++) {
        const px = x + 0.5, py = y + 0.5;
        let onEdge = false;
        for (let i = 0; i < worldPts.length; i++) {
          const p1 = worldPts[i], p2 = worldPts[(i + 1) % worldPts.length];
          if (distToSegmentSq(px, py, p1[0], p1[1], p2[0], p2[1]) <= 1.2) {
            onEdge = true;
            break;
          }
        }
        const idx = (y * W + x) * 3;
        if (onEdge) {
          buf[idx] = 17; buf[idx + 1] = 17; buf[idx + 2] = 17;
        } else if (fillRgb && pointInPoly(px, py, worldPts)) {
          buf[idx] = fillRgb[0]; buf[idx + 1] = fillRgb[1]; buf[idx + 2] = fillRgb[2];
        }
      }
    }
  }
  return buf;
}

export function pixelDiffRatio(a, b) {
  let diff = 0;
  for (let i = 0; i < a.length; i += 3) {
    if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 30) {
      diff++;
    }
  }
  return diff / (a.length / 3);
}

// Seeded PRNG (mulberry32)
function createRng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(arr, rng) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function opKind(op) {
  if (op.startsWith('scale_')) return 'scale';
  if (op.startsWith('rotate_')) return 'rotate';
  if (op.startsWith('shear_')) return 'shear';
  if (op === 'reflect') return 'reflect';
  if (op.startsWith('fill(')) return 'fill';
  return op;
}

function pickOpForKind(kind, rng) {
  if (kind === 'scale') return rng() < 0.5 ? 'scale_up' : 'scale_down';
  if (kind === 'rotate') return rng() < 0.5 ? 'rotate_clockwise' : 'rotate_counterclockwise';
  if (kind === 'shear') return rng() < 0.5 ? 'shear_horizontal' : 'shear_vertical';
  return 'reflect';
}

function designSet(numQuestions, numGeoSteps, seed) {
  const rng = createRng(seed);
  const answersPool = [];
  for (let i = 0; i < numQuestions; i++) answersPool.push((i % 4) + 1);
  const answers = shuffle(answersPool, rng);

  const problems = [];
  const colors = ['red', 'green', 'yellow', 'blue'];

  for (let q = 0; q < numQuestions; q++) {
    const pickedShapes = shuffle(DESIGN_SHAPES, rng).slice(0, 4);
    const A = [pickedShapes[0], pickedShapes[1]];
    const C = [pickedShapes[2], pickedShapes[3]];

    // Choose transformation kinds per shape satisfying Section 5 rules:
    // - Set 4T (3 geo steps): 3 different kinds per shape (rotate, scale, reflect)
    // - Set 3T (2 geo steps): 2 different kinds per shape, no same kind twice on a shape
    // - Both shapes must not receive same kind at the same step
    // - At most 1 shear per entire question, at most 1 scale per shape
    let s0Kinds, s1Kinds;
    for (let attempt = 0; attempt < 200; attempt++) {
      if (numGeoSteps === 3) {
        s0Kinds = shuffle(['rotate', 'scale', 'reflect'], rng);
        s1Kinds = shuffle(['rotate', 'scale', 'reflect'], rng);
      } else {
        const pool = ['rotate', 'scale', 'reflect', 'shear'];
        s0Kinds = shuffle(pool, rng).slice(0, 2);
        s1Kinds = shuffle(pool, rng).slice(0, 2);
      }
      const sameStep = s0Kinds.some((k, idx) => k === s1Kinds[idx]);
      const shearCount = [...s0Kinds, ...s1Kinds].filter((k) => k === 'shear').length;
      if (!sameStep && shearCount <= 1) break;
    }

    const transforms = [];
    for (let step = 0; step < numGeoSteps; step++) {
      transforms.push([pickOpForKind(s0Kinds[step], rng), pickOpForKind(s1Kinds[step], rng)]);
    }

    // Final fill step: both fills must differ, at least one must be a color
    const fillChoices = shuffle([...colors, 'empty'], rng);
    const f0 = fillChoices[0];
    const f1 = f0 === 'empty' ? colors[Math.floor(rng() * colors.length)] : fillChoices[1];
    transforms.push([`fill(${f0})`, `fill(${f1})`]);

    problems.push({
      id: q + 1,
      A,
      C,
      transforms,
      answer: answers[q],
    });
  }

  return problems;
}

function mutateOp(op, variant) {
  const flipMap = {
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
    const idx = cols.indexOf(op.slice(5, -1));
    return `fill(${cols[(Math.max(0, idx) + variant + 1) % cols.length]})`;
  }
  return flipMap[op] || 'scale_up';
}

export function generateOptionsWithPixelCheck(problem) {
  const N = problem.transforms.length;
  const correctIdx = problem.answer - 1;
  const correctTrace = runEngine(problem.C, problem.transforms, N);
  const correctStates = correctTrace.map((t) => t.final);
  const selectedRasters = [rasterizePanelStates(problem.C, correctStates)];

  const candidates = [];
  const rows = problem.transforms.length;
  const cols = problem.transforms[0].length;

  // Swapped positions
  candidates.push({ shapes: [...problem.C].reverse(), transforms: problem.transforms });
  const swappedTr = problem.transforms.map((r) => [...r]);
  for (let r = 0; r < rows; r++) {
    [swappedTr[r][0], swappedTr[r][1]] = [swappedTr[r][1], swappedTr[r][0]];
  }
  candidates.push({ shapes: problem.C, transforms: swappedTr });

  // Controlled errors (wrong fill, wrong scale, extra 45/90 rotation, wrong shear, wrong reflect)
  for (let variant = 0; variant < 4; variant++) {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cloned = problem.transforms.map((row) => [...row]);
        cloned[r][c] = mutateOp(cloned[r][c], variant);
        candidates.push({ shapes: problem.C, transforms: cloned });
      }
    }
  }
  for (const op0 of ['rotate_45', 'scale_up', 'scale_down', 'reflect']) {
    const cloned = problem.transforms.map((row) => [...row]);
    cloned[0][0] = op0;
    candidates.push({ shapes: problem.C, transforms: cloned });
  }
  for (const alt of DESIGN_SHAPES) {
    if (!problem.C.includes(alt)) {
      candidates.push({ shapes: [alt, problem.C[1]], transforms: problem.transforms });
    }
  }
  // Multi-change fallback (wrong shape + fill color + scale_up) to guarantee >4% pixel difference
  const fillCols = ['red', 'green', 'yellow', 'blue'];
  for (const fc of fillCols) {
    for (const alt of DESIGN_SHAPES) {
      if (!problem.C.includes(alt)) {
        const cloned = problem.transforms.map((row) => [...row]);
        cloned[0][0] = 'scale_up';
        cloned[0][1] = 'scale_up';
        cloned[cloned.length - 1] = [`fill(${fc})`, `fill(${fc})`];
        candidates.push({ shapes: [alt, problem.C[1]], transforms: cloned });
      }
    }
  }

  const distractors = [];
  for (const cand of candidates) {
    if (distractors.length >= 3) break;
    const states = runEngine(cand.shapes, cand.transforms, N).map((t) => t.final);
    const raster = rasterizePanelStates(cand.shapes, states);
    if (selectedRasters.every((prev) => pixelDiffRatio(prev, raster) > 0.04)) {
      selectedRasters.push(raster);
      distractors.push({ shapes: cand.shapes, states, raster });
    }
  }

  let dIdx = 0;
  return [0, 1, 2, 3].map((optIdx) =>
    optIdx === correctIdx
      ? { shapes: problem.C, states: correctStates, raster: selectedRasters[0] }
      : distractors[dIdx++]
  );
}

// Simple 5x7 bitmap glyphs for PNG labels (A, B, C, D, ?, 1, 2, 3, 4)
const GLYPHS = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  '?': ['01110', '10001', '00001', '00110', '00100', '00000', '00100'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
};

function drawGlyph(img, W, ch, cx, cy, scale) {
  const g = GLYPHS[ch];
  if (!g) return;
  const gw = 5 * scale, gh = 7 * scale;
  const sx = Math.round(cx - gw / 2), sy = Math.round(cy - gh / 2);
  for (let r = 0; r < 7; r++) {
    for (let c = 0; c < 5; c++) {
      if (g[r][c] === '1') {
        for (let dy = 0; dy < scale; dy++) {
          for (let dx = 0; dx < scale; dx++) {
            const x = sx + c * scale + dx;
            const y = sy + r * scale + dy;
            const idx = (y * W + x) * 3;
            img[idx] = 17; img[idx + 1] = 17; img[idx + 2] = 17;
          }
        }
      }
    }
  }
}

function encodePngRgb(W, H, rgb) {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    const rowStart = y * (1 + W * 3);
    raw[rowStart] = 0; // filter type 0
    rgb.copy(raw, rowStart + 1, y * W * 3, (y + 1) * W * 3);
  }
  const compressed = zlib.deflateSync(raw, { level: 6 });

  const crcTable = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crcTable[n] = c >>> 0;
  }
  const crc32 = (buf) => {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const t = Buffer.from(type, 'ascii');
    const crcBuf = Buffer.concat([t, data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(crcBuf), 0);
    return Buffer.concat([len, t, data, crc]);
  };

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;

  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', compressed),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function renderSheetPngBuffer(problem, options) {
  const { W, H, S, X, TOP_Y, BOT_Y } = SHEET_CFG;
  const img = Buffer.alloc(W * H * 3, 255);
  const N = problem.transforms.length;

  const panelA = rasterizePanelStates(problem.A, runEngine(problem.A, problem.transforms, 0).map((t) => t.final));
  const panelB = rasterizePanelStates(problem.A, runEngine(problem.A, problem.transforms, N).map((t) => t.final));
  const panelC = rasterizePanelStates(problem.C, runEngine(problem.C, problem.transforms, 0).map((t) => t.final));

  const blitPanel = (panelBuf, ox, oy) => {
    for (let py = 0; py < S; py++) {
      for (let px = 0; px < S; px++) {
        const src = (py * S + px) * 3;
        const dst = ((oy + py) * W + (ox + px)) * 3;
        const isBorder = px === 0 || py === 0 || px === S - 1 || py === S - 1;
        if (isBorder) {
          img[dst] = 34; img[dst + 1] = 34; img[dst + 2] = 34;
        } else {
          img[dst] = panelBuf[src]; img[dst + 1] = panelBuf[src + 1]; img[dst + 2] = panelBuf[src + 2];
        }
      }
    }
  };

  blitPanel(panelA, X[0], TOP_Y);
  blitPanel(panelB, X[1], TOP_Y);
  blitPanel(panelC, X[2], TOP_Y);
  drawGlyph(img, W, '?', X[3] + S / 2, TOP_Y + S / 2, 7);

  ['A', 'B', 'C', 'D'].forEach((ch, i) => drawGlyph(img, W, ch, X[i] + S / 2, TOP_Y + S + 95, 3));
  options.forEach((opt, i) => {
    blitPanel(opt.raster, X[i], BOT_Y);
    drawGlyph(img, W, String(i + 1), X[i] + S / 2, BOT_Y + S + 95, 3);
  });

  return encodePngRgb(W, H, img);
}

function formatQuestionLine(p) {
  const trStr = p.transforms.map((t, i) => `transform${i + 1}=(${t.join(',')})`).join(', ');
  return `Problem ${p.id}: A=(${p.A.join(',')}), C=(${p.C.join(',')}), ${trStr}`;
}

export function generateAllSets(outRoot, seed = 20261209) {
  const set4t = designSet(10, 3, seed);
  const set3t = designSet(5, 2, seed + 1000);

  const writeSet = (dirName, problems) => {
    const dir = path.join(outRoot, dirName);
    fs.mkdirSync(dir, { recursive: true });
    const qLines = problems.map(formatQuestionLine).join('\n');
    const aLines = problems.map((p) => String(p.answer)).join('\n');
    fs.writeFileSync(path.join(dir, 'questions.txt'), qLines + '\n', 'utf8');
    fs.writeFileSync(path.join(dir, 'answers.txt'), aLines + '\n', 'utf8');

    const parsed = problems.map((p) => {
      const options = generateOptionsWithPixelCheck(p);
      const pngBuf = renderSheetPngBuffer(p, options);
      fs.writeFileSync(path.join(dir, `problem_${p.id}.png`), pngBuf);
      const traceA = runEngine(p.A, p.transforms, p.transforms.length);
      const traceC = runEngine(p.C, p.transforms, p.transforms.length);
      return {
        id: p.id,
        A: p.A,
        C: p.C,
        transforms: p.transforms,
        answer: p.answer,
        netScaleA: traceA.map((t) => Number(t.accumulatedScale.toFixed(4))),
        netScaleC: traceC.map((t) => Number(t.accumulatedScale.toFixed(4))),
        finalB: traceA.map((t) => t.final),
        finalD: traceC.map((t) => t.final),
      };
    });

    fs.writeFileSync(path.join(dir, 'parsed.json'), JSON.stringify(parsed, null, 2) + '\n', 'utf8');
    return parsed;
  };

  const p4 = writeSet('set_4t', set4t);
  const p3 = writeSet('set_3t', set3t);
  return { set4t: p4, set3t: p3 };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const seedArgIdx = process.argv.indexOf('--seed');
  const seed = seedArgIdx >= 0 ? Number(process.argv[seedArgIdx + 1]) : 20261209;
  const outRoot = path.resolve(process.cwd(), 'generated');
  const res = generateAllSets(outRoot, seed);
  console.log(`Generated Set 4T (${res.set4t.length} problems) and Set 3T (${res.set3t.length} problems) in ${outRoot} with seed ${seed}`);
}
