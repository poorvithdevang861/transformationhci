#!/usr/bin/env node
/**
 * Automated Acceptance Tests (Tests 1–8) for Mental-Model Shape-Transformation Pipeline.
 * Run: node scripts/acceptance-tests.mjs
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import {
  HINT_CFG,
  computeBounds,
  generateAllSets,
  generateOptionsWithPixelCheck,
  initialPose,
  nudgePoseToMargin,
  pixelDiffRatio,
  runEngine,
  stepPose,
} from './generate-sets.mjs';

const ROOT = process.cwd();
const SET_4T_DIR = path.join(ROOT, 'generated', 'set_4t');
const SET_3T_DIR = path.join(ROOT, 'generated', 'set_3t');

const results = [];
function test(name, fn) {
  try {
    fn();
    results.push({ name, ok: true });
    console.log(`PASS: ${name}`);
  } catch (err) {
    results.push({ name, ok: false, error: err.message });
    console.error(`FAIL: ${name} -> ${err.message}`);
  }
}

function parseTxt(qTxt, aTxt) {
  const qLines = qTxt.trim().split(/\r?\n/).filter(Boolean);
  const aLines = aTxt.trim().split(/\r?\n/).filter(Boolean).map(Number);
  assert.equal(qLines.length, aLines.length, 'Question and answer line counts must match');
  return qLines.map((line, i) => {
    const m = line.match(/^Problem\s+(\d+):\s*(.*)$/i);
    assert.ok(m, `Cannot parse line ${i + 1}: ${line}`);
    const fields = {};
    for (const g of m[2].matchAll(/(\w+)=\((.*?)\)(?=\s*,\s*\w+=\(|\s*$)/g)) {
      fields[g[1]] = g[2].split(/,(?![^()]*\))/).map((s) => s.trim());
    }
    const ks = Object.keys(fields).filter((k) => /^transform\d+$/.test(k)).sort((a, b) => Number(a.slice(9)) - Number(b.slice(9)));
    return { id: Number(m[1]), A: fields.A, C: fields.C, transforms: ks.map((k) => fields[k]), answer: aLines[i] };
  });
}

const set4t = parseTxt(
  fs.readFileSync(path.join(SET_4T_DIR, 'questions.txt'), 'utf8'),
  fs.readFileSync(path.join(SET_4T_DIR, 'answers.txt'), 'utf8')
);
const set3t = parseTxt(
  fs.readFileSync(path.join(SET_3T_DIR, 'questions.txt'), 'utf8'),
  fs.readFileSync(path.join(SET_3T_DIR, 'answers.txt'), 'utf8')
);
const allProblems = [...set4t, ...set3t];

// Test 1: Parsing
test('Test 1: Parsing (15 total, 10 in Set 4T, 5 in Set 3T)', () => {
  assert.equal(set4t.length, 10);
  assert.equal(set3t.length, 5);
  assert.equal(allProblems.length, 15);
  for (const p of allProblems) {
    assert.ok(p.answer >= 1 && p.answer <= 4, `Invalid answer ${p.answer}`);
    assert.ok(!p.A.includes('circle') && !p.A.includes('plus'), 'Unsupported design shape in A');
    assert.ok(!p.C.includes('circle') && !p.C.includes('plus'), 'Unsupported design shape in C');
  }
});

// Test 2: Transformation counts
test('Test 2: Transformation counts (4 steps in Set 4T, 3 steps in Set 3T)', () => {
  for (const p of set4t) {
    assert.equal(p.transforms.length, 4);
    for (const step of p.transforms) assert.equal(step.length, p.A.length);
  }
  for (const p of set3t) {
    assert.equal(p.transforms.length, 3);
    for (const step of p.transforms) assert.equal(step.length, p.A.length);
  }
});

// Test 3: Panel boundaries (4px safety margin, matrix unchanged by nudging)
test('Test 3: Panel boundaries (4px margin, position nudging preserves matrix)', () => {
  for (const p of allProblems) {
    for (const shapes of [p.A, p.C]) {
      const trace = runEngine(shapes, p.transforms);
      for (let i = 0; i < shapes.length; i++) {
        const b = computeBounds(shapes[i], shapes.length, trace[i].final);
        assert.ok(b.minX >= HINT_CFG.MARGIN - 0.1, `minX ${b.minX} < margin`);
        assert.ok(b.maxX <= HINT_CFG.W - HINT_CFG.MARGIN + 0.1, `maxX ${b.maxX} > W-margin`);
        assert.ok(b.minY >= HINT_CFG.MARGIN - 0.1, `minY ${b.minY} < margin`);
        assert.ok(b.maxY <= HINT_CFG.W - HINT_CFG.MARGIN + 0.1, `maxY ${b.maxY} > W-margin`);
        // Verify nudgePoseToMargin never alters matrix L
        const nudged = nudgePoseToMargin(shapes[i], shapes.length, trace[i].final);
        assert.deepEqual(nudged.L, trace[i].final.L);
      }
    }
  }
});

// Test 4: Transformation accuracy
test('Test 4: Transformation accuracy (D matrix, net scale factor, animation==static)', () => {
  const parsed4 = JSON.parse(fs.readFileSync(path.join(SET_4T_DIR, 'parsed.json'), 'utf8'));
  const parsed3 = JSON.parse(fs.readFileSync(path.join(SET_3T_DIR, 'parsed.json'), 'utf8'));
  for (const [p, rec] of [...set4t.map((p, i) => [p, parsed4[i]]), ...set3t.map((p, i) => [p, parsed3[i]])]) {
    const traceC = runEngine(p.C, p.transforms);
    for (let i = 0; i < p.C.length; i++) {
      assert.deepEqual(traceC[i].final.L, rec.finalD[i].L);
      const expectedScale = p.transforms.reduce(
        (acc, t) => acc * (t[i] === 'scale_down' ? HINT_CFG.DOWN : t[i] === 'scale_up' ? HINT_CFG.UP : 1),
        1
      );
      assert.ok(Math.abs(traceC[i].accumulatedScale - expectedScale) < 1e-6);
      assert.ok(Math.abs(rec.netScaleC[i] - expectedScale) < 1e-3);
    }
  }
});

// Test 5: Option distinction (>4% pairwise pixel difference)
test('Test 5: Option distinction (minimum pairwise pixel diff > 4%)', () => {
  for (const p of allProblems) {
    const opts = generateOptionsWithPixelCheck(p);
    assert.equal(opts.length, 4);
    for (let i = 0; i < 4; i++) {
      for (let j = i + 1; j < 4; j++) {
        const diff = pixelDiffRatio(opts[i].raster, opts[j].raster);
        assert.ok(diff > 0.04, `Problem ${p.id} options ${i + 1} & ${j + 1} diff ${(diff * 100).toFixed(2)}% <= 4%`);
      }
    }
  }
});

// Test 6: Deterministic generation
test('Test 6: Deterministic generation (identical outputs for same seed)', () => {
  const tmp1 = fs.mkdtempSync(path.join(os.tmpdir(), 'ta-gen1-'));
  const tmp2 = fs.mkdtempSync(path.join(os.tmpdir(), 'ta-gen2-'));
  try {
    generateAllSets(tmp1, 20261209);
    generateAllSets(tmp2, 20261209);
    for (const sub of ['set_4t', 'set_3t']) {
      for (const fname of fs.readdirSync(path.join(tmp1, sub))) {
        const b1 = fs.readFileSync(path.join(tmp1, sub, fname));
        const b2 = fs.readFileSync(path.join(tmp2, sub, fname));
        assert.ok(b1.equals(b2), `Mismatch in ${sub}/${fname}`);
      }
    }
  } finally {
    fs.rmSync(tmp1, { recursive: true, force: true });
    fs.rmSync(tmp2, { recursive: true, force: true });
  }
});

// Test 7: Animation correctness
test('Test 7: Animation correctness (sequential state, intermediate frames, replay reset)', () => {
  for (const p of allProblems) {
    for (const shapes of [p.A, p.C]) {
      for (let sIdx = 0; sIdx < shapes.length; sIdx++) {
        let cur = initialPose(sIdx, shapes.length);
        const initCopy = JSON.parse(JSON.stringify(cur));
        for (let step = 0; step < p.transforms.length; step++) {
          const mid = stepPose(cur, p.transforms[step][sIdx], 0.5);
          assert.ok(mid.L.every((v) => Number.isFinite(v)));
          cur = stepPose(cur, p.transforms[step][sIdx], 1);
        }
        const finalEngine = runEngine(shapes, p.transforms)[sIdx].final;
        const nudgedCur = nudgePoseToMargin(shapes[sIdx], shapes.length, cur);
        assert.deepEqual(nudgedCur.L, finalEngine.L);
        assert.equal(nudgedCur.fill, finalEngine.fill);
        // Replay restores exact initial state
        assert.deepEqual(initialPose(sIdx, shapes.length), initCopy);
      }
    }
  }
});

// Test 8: Learner security (server.py strips answer, finalD, and rejects invalid batches)
test('Test 8: Learner security & strict backend validation', () => {
  const pyOut = execFileSync(
    'python3',
    [
      '-c',
      `
import json, server
sample = {"id": 1, "A": ["pentagon", "triangle"], "C": ["ellipse", "diamond"], "transforms": [["scale_down", "reflect"]], "answer": 2, "netScaleA": [0.78, 1.0], "finalB": [], "finalD": [{"x": 10}]}
stripped = server._strip_solution_for_learner(sample)
assert "answer" not in stripped, "answer leaked"
assert "finalD" not in stripped, "finalD leaked"
bad = {"problems": [{"id": 1, "A": ["unknown_shape"], "C": ["diamond"], "transforms": [["reflect"]], "answer": 9}]}
errs = server._validate_problem_set_payload(bad)
assert len(errs) >= 2, "validation did not catch errors"
print("SECURITY_OK")
`,
    ],
    { encoding: 'utf8' }
  );
  assert.ok(pyOut.includes('SECURITY_OK'));
});

const failed = results.filter((r) => !r.ok);
console.log(`\nSummary: ${results.length - failed.length}/${results.length} tests passed.`);
if (failed.length > 0) process.exit(1);
