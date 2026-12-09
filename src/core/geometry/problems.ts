import { parseSpec, hintsFor } from './spec-parser';
import {
  UploadedProblem,
  parseQuestionsAndAnswers,
  DEFAULT_4_TRANSFORM_QUESTIONS_TXT,
  DEFAULT_4_TRANSFORM_ANSWERS_TXT,
  DEFAULT_3_TRANSFORM_QUESTIONS_TXT,
  DEFAULT_3_TRANSFORM_ANSWERS_TXT,
} from './hint-builder';

export interface ProblemSet {
  name: string;
  dir: string;
  specs: string[];
  answers: number[];
}

export interface CuratedProblem {
  id: string;
  category: 'animated' | 'static' | 'mixed';
  problemIdx: number;
  globalId: number;
  title: string;
  setIdx: number;
  sheetProblemIdx: number;
  spec: string;
  answer: number;
  uploadedProblem?: UploadedProblem;
}

export const SETS: ProblemSet[] = [
  {
    name: 'Set 1',
    dir: 'img/set1/',
    specs: [
      // Color-only sheets (kept for explore / reference; excluded from study banks)
      'Problem 1: A=(ellipse,diamond), C=(circle,heart), transform1=(fill(empty),fill(yellow))',
      // Was wrongly coded as scale_down + shear_vertical; sheet shows rotate + horizontal shear
      'Problem 2: A=(heart,star), C=(circle,diamond), transform1=(rotate_counterclockwise,shear_horizontal)',
      'Problem 3: A=(circle,triangle), C=(star,hexagon), transform1=(fill(blue),fill(green))',
      'Problem 4: A=(rectangle,pentagon), C=(triangle,plus), transform1=(reflect,scale_down)',
      'Problem 5: A=(hexagon,plus), C=(star,rectangle), transform1=(shear_vertical,shear_horizontal)',
      'Problem 6: A=(heart,circle), C=(triangle,plus), transform1=(rotate_counterclockwise,shear_horizontal)',
      'Problem 7: A=(heart,pentagon), C=(plus,star), transform1=(rotate_counterclockwise,shear_horizontal)',
      'Problem 8: A=(star,hexagon), C=(diamond,arrow), transform1=(fill(yellow),fill(yellow))',
      'Problem 9: A=(circle,ellipse), C=(hexagon,plus), transform1=(fill(yellow),fill(yellow))',
      'Problem 10: A=(heart,circle), C=(diamond,hexagon), transform1=(scale_up,shear_horizontal)'
    ],
    answers: [2, 4, 2, 4, 3, 4, 2, 3, 4, 1]
  },
  {
    name: 'Set 2',
    dir: 'img/set2/',
    specs: [
      'Problem 1: A=(heart,circle), C=(pentagon,diamond), transform1=(rotate_counterclockwise,scale_up), transform2=(fill(red),fill(yellow))',
      'Problem 2: A=(diamond,star), C=(hexagon,plus), transform1=(rotate_counterclockwise,shear_horizontal), transform2=(fill(yellow),fill(red))',
      'Problem 3: A=(rectangle,diamond), C=(arrow,triangle), transform1=(shear_vertical,rotate_clockwise), transform2=(fill(red),fill(empty))',
      'Problem 4: A=(star,hexagon), C=(circle,arrow), transform1=(scale_down,shear_horizontal), transform2=(fill(red),fill(empty))',
      'Problem 5: A=(plus,diamond), C=(triangle,pentagon), transform1=(scale_down,shear_vertical), transform2=(fill(green),fill(blue))',
      'Problem 6: A=(ellipse,rectangle), C=(triangle,circle), transform1=(scale_up,rotate_counterclockwise), transform2=(fill(green),fill(red))',
      'Problem 7: A=(circle,triangle), C=(rectangle,diamond), transform1=(scale_up,shear_horizontal), transform2=(fill(blue),fill(empty))',
      'Problem 8: A=(circle,star), C=(arrow,diamond), transform1=(reflect,shear_vertical), transform2=(fill(empty),fill(blue))',
      'Problem 9: A=(diamond,circle), C=(star,arrow), transform1=(reflect,shear_vertical), transform2=(fill(red),fill(empty))',
      'Problem 10: A=(star,circle), C=(hexagon,diamond), transform1=(reflect,shear_horizontal), transform2=(fill(yellow),fill(red))'
    ],
    answers: [1, 4, 3, 4, 2, 1, 4, 2, 4, 4]
  }
];

/** True when every real hint is a fill — these are too simple for the study. */
export function isColorOnlySpec(spec: string): boolean {
  const hints = hintsFor(parseSpec(spec));
  return hints.length > 0 && hints.every((h) => h.op.type === 'fill');
}

/** Study problems need multiple non-fill or multi-step transformations (at least 2 hints, not color-only). */
export function isMultiTransformSpec(spec: string): boolean {
  const hints = hintsFor(parseSpec(spec));
  return hints.length >= 2 && !isColorOnlySpec(spec);
}

function buildBank(
  category: CuratedProblem['category'],
  idPrefix: string,
  globalStart: number,
  entries: { setIdx: number; sheetProblemIdx: number }[]
): CuratedProblem[] {
  return entries.map((e, i) => {
    const set = SETS[e.setIdx];
    const spec = set.specs[e.sheetProblemIdx];
    if (!isMultiTransformSpec(spec)) {
      throw new Error(`Bank entry ${idPrefix}-${i + 1} is not multi-transform: ${spec}`);
    }
    return {
      id: `${idPrefix}-${i + 1}`,
      category,
      problemIdx: i,
      globalId: globalStart + i,
      title: `${category[0].toUpperCase()}${category.slice(1)} Problem ${i + 1}`,
      setIdx: e.setIdx,
      sheetProblemIdx: e.sheetProblemIdx,
      spec,
      answer: set.answers[e.sheetProblemIdx]
    };
  });
}

/* Multi-transform Set 1 sheets only (skips color-only 1, 3, 8, 9). */
const SET1_MULTI = [1, 3, 4, 5, 6, 9].map((sheetProblemIdx) => ({ setIdx: 0, sheetProblemIdx }));
/* All Set 2 sheets are geometric + fill (3–4 hints each). */
const SET2_ALL = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((sheetProblemIdx) => ({ setIdx: 1, sheetProblemIdx }));

// ============================================================================
// 15 ANIMATED PROBLEMS — Set 2 (10) + multi-transform Set 1 (5)
// ============================================================================
export const ANIMATED_BANK: CuratedProblem[] = buildBank('animated', 'anim', 1, [
  ...SET2_ALL,
  ...SET1_MULTI.slice(0, 5)
]);

// ============================================================================
// 15 STATIC PROBLEMS — multi Set 1 (6) + Set 2 (9), different mix from animated
// ============================================================================
export const STATIC_BANK: CuratedProblem[] = buildBank('static', 'static', 16, [
  ...SET1_MULTI,
  ...SET2_ALL.slice(0, 9)
]);

// ============================================================================
// 15 MIXED PROBLEMS — Set 2 (10) + multi Set 1 (5)
// ============================================================================
export const MIXED_BANK: CuratedProblem[] = buildBank('mixed', 'mixed', 31, [
  ...SET2_ALL,
  ...SET1_MULTI.slice(0, 5)
]);

export function sampleRandom<T>(array: T[], count: number): T[] {
  const copy = [...array];
  const result: T[] = [];
  for (let i = 0; i < count && copy.length > 0; i++) {
    const idx = Math.floor(Math.random() * copy.length);
    result.push(copy.splice(idx, 1)[0]);
  }
  return result;
}

export function shuffleArray<T>(array: T[]): T[] {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

const fourTransformParsed = parseQuestionsAndAnswers(
  DEFAULT_4_TRANSFORM_QUESTIONS_TXT,
  DEFAULT_4_TRANSFORM_ANSWERS_TXT
).items;

const threeTransformParsed = parseQuestionsAndAnswers(
  DEFAULT_3_TRANSFORM_QUESTIONS_TXT,
  DEFAULT_3_TRANSFORM_ANSWERS_TXT
).items;

export const DEFAULT_15_UPLOADED_PROBLEMS: UploadedProblem[] = [
  ...fourTransformParsed.map((p, i) => ({ ...p, id: i + 1 })),
  ...threeTransformParsed.map((p, i) => ({ ...p, id: fourTransformParsed.length + i + 1 })),
];

/**
 * Curates a 15-question experiment session from the new 15-problem bank:
 * 10 four-transformation problems + 5 three-transformation problems,
 * balanced across animated (5), static (5), and mixed (5) conditions and shuffled.
 */
export function curateParticipantSession(): CuratedProblem[] {
  const conditions: ('animated' | 'static' | 'mixed')[] = shuffleArray([
    'animated', 'animated', 'animated', 'animated', 'animated',
    'static', 'static', 'static', 'static', 'static',
    'mixed', 'mixed', 'mixed', 'mixed', 'mixed',
  ]);

  const curated: CuratedProblem[] = DEFAULT_15_UPLOADED_PROBLEMS.map((p, idx) => ({
    id: `default-${p.id}`,
    category: conditions[idx],
    problemIdx: idx,
    globalId: p.id,
    title: `Problem ${p.id}`,
    setIdx: 0,
    sheetProblemIdx: idx,
    spec: '',
    answer: p.answer ?? 1,
    uploadedProblem: p,
  }));

  return shuffleArray(curated);
}

export const SHEET = { W: 727, H: 723, OPT_X: [17, 199, 381, 563], OPT_Y: 378, S: 147, TOP_H: 290 };

export function optionCropPosition(n: number): string {
  return `${(SHEET.OPT_X[n] / (SHEET.W - SHEET.S)) * 100}% ${(SHEET.OPT_Y / (SHEET.H - SHEET.S)) * 100}%`;
}

export function sheetUrl(set: ProblemSet, idx: number): string {
  const filename = `problem_${idx + 1}.png`;
  const cleanDir = set.dir.replace(/^\//, '');
  const path = cleanDir + filename;

  if (typeof document !== 'undefined' && document.baseURI) {
    try {
      const fullUrl = new URL(path, document.baseURI).href;
      const safeUrl = fullUrl.replace(/\(/g, '%28').replace(/\)/g, '%29');
      return `url("${safeUrl}")`;
    } catch {}
  }
  return `url("${path}")`;
}
