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
}

export const SETS: ProblemSet[] = [
  {
    name: 'Set 1',
    dir: 'img/set1/',
    specs: [
      'Problem 1: A=(ellipse,diamond), C=(circle,heart), transform1=(fill(empty),fill(yellow))',
      'Problem 2: A=(heart,star), C=(circle,diamond), transform1=(scale_down,shear_vertical)',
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

// ============================================================================
// 15 ANIMATED PROBLEMS (Animated Hints)
// ============================================================================
export const ANIMATED_BANK: CuratedProblem[] = [
  {
    id: 'anim-1',
    category: 'animated',
    problemIdx: 0,
    globalId: 1,
    title: 'Animated Problem 1',
    setIdx: 0,
    sheetProblemIdx: 0,
    spec: 'Problem 1: A=(ellipse,diamond), C=(circle,heart), transform1=(fill(empty),fill(yellow))',
    answer: 2
  },
  {
    id: 'anim-2',
    category: 'animated',
    problemIdx: 1,
    globalId: 2,
    title: 'Animated Problem 2',
    setIdx: 0,
    sheetProblemIdx: 1,
    spec: 'Problem 2: A=(heart,star), C=(circle,diamond), transform1=(scale_down,shear_vertical)',
    answer: 4
  },
  {
    id: 'anim-3',
    category: 'animated',
    problemIdx: 2,
    globalId: 3,
    title: 'Animated Problem 3',
    setIdx: 0,
    sheetProblemIdx: 2,
    spec: 'Problem 3: A=(circle,triangle), C=(star,hexagon), transform1=(fill(blue),fill(green))',
    answer: 2
  },
  {
    id: 'anim-4',
    category: 'animated',
    problemIdx: 3,
    globalId: 4,
    title: 'Animated Problem 4',
    setIdx: 0,
    sheetProblemIdx: 3,
    spec: 'Problem 4: A=(rectangle,pentagon), C=(triangle,plus), transform1=(reflect,scale_down)',
    answer: 4
  },
  {
    id: 'anim-5',
    category: 'animated',
    problemIdx: 4,
    globalId: 5,
    title: 'Animated Problem 5',
    setIdx: 0,
    sheetProblemIdx: 4,
    spec: 'Problem 5: A=(hexagon,plus), C=(star,rectangle), transform1=(shear_vertical,shear_horizontal)',
    answer: 3
  },
  {
    id: 'anim-6',
    category: 'animated',
    problemIdx: 5,
    globalId: 6,
    title: 'Animated Problem 6',
    setIdx: 0,
    sheetProblemIdx: 5,
    spec: 'Problem 6: A=(heart,circle), C=(triangle,plus), transform1=(rotate_counterclockwise,shear_horizontal)',
    answer: 4
  },
  {
    id: 'anim-7',
    category: 'animated',
    problemIdx: 6,
    globalId: 7,
    title: 'Animated Problem 7',
    setIdx: 0,
    sheetProblemIdx: 6,
    spec: 'Problem 7: A=(heart,pentagon), C=(plus,star), transform1=(rotate_counterclockwise,shear_horizontal)',
    answer: 2
  },
  {
    id: 'anim-8',
    category: 'animated',
    problemIdx: 7,
    globalId: 8,
    title: 'Animated Problem 8',
    setIdx: 0,
    sheetProblemIdx: 7,
    spec: 'Problem 8: A=(star,hexagon), C=(diamond,arrow), transform1=(fill(yellow),fill(yellow))',
    answer: 3
  },
  {
    id: 'anim-9',
    category: 'animated',
    problemIdx: 8,
    globalId: 9,
    title: 'Animated Problem 9',
    setIdx: 0,
    sheetProblemIdx: 8,
    spec: 'Problem 9: A=(circle,ellipse), C=(hexagon,plus), transform1=(fill(yellow),fill(yellow))',
    answer: 4
  },
  {
    id: 'anim-10',
    category: 'animated',
    problemIdx: 9,
    globalId: 10,
    title: 'Animated Problem 10',
    setIdx: 0,
    sheetProblemIdx: 9,
    spec: 'Problem 10: A=(heart,circle), C=(diamond,hexagon), transform1=(scale_up,shear_horizontal)',
    answer: 1
  },
  {
    id: 'anim-11',
    category: 'animated',
    problemIdx: 10,
    globalId: 11,
    title: 'Animated Problem 11',
    setIdx: 1,
    sheetProblemIdx: 0,
    spec: 'Problem 11: A=(heart,circle), C=(pentagon,diamond), transform1=(rotate_counterclockwise,scale_up), transform2=(fill(red),fill(yellow))',
    answer: 1
  },
  {
    id: 'anim-12',
    category: 'animated',
    problemIdx: 11,
    globalId: 12,
    title: 'Animated Problem 12',
    setIdx: 1,
    sheetProblemIdx: 1,
    spec: 'Problem 12: A=(diamond,star), C=(hexagon,plus), transform1=(rotate_counterclockwise,shear_horizontal), transform2=(fill(yellow),fill(red))',
    answer: 4
  },
  {
    id: 'anim-13',
    category: 'animated',
    problemIdx: 12,
    globalId: 13,
    title: 'Animated Problem 13',
    setIdx: 1,
    sheetProblemIdx: 2,
    spec: 'Problem 13: A=(rectangle,diamond), C=(arrow,triangle), transform1=(shear_vertical,rotate_clockwise), transform2=(fill(red),fill(empty))',
    answer: 3
  },
  {
    id: 'anim-14',
    category: 'animated',
    problemIdx: 13,
    globalId: 14,
    title: 'Animated Problem 14',
    setIdx: 1,
    sheetProblemIdx: 3,
    spec: 'Problem 14: A=(star,hexagon), C=(circle,arrow), transform1=(scale_down,shear_horizontal), transform2=(fill(red),fill(empty))',
    answer: 4
  },
  {
    id: 'anim-15',
    category: 'animated',
    problemIdx: 14,
    globalId: 15,
    title: 'Animated Problem 15',
    setIdx: 1,
    sheetProblemIdx: 4,
    spec: 'Problem 15: A=(plus,diamond), C=(triangle,pentagon), transform1=(scale_down,shear_vertical), transform2=(fill(green),fill(blue))',
    answer: 2
  }
];

// ============================================================================
// 15 STATIC PROBLEMS (Textual Hints)
// ============================================================================
export const STATIC_BANK: CuratedProblem[] = [
  {
    id: 'static-1',
    category: 'static',
    problemIdx: 0,
    globalId: 16,
    title: 'Static Problem 1',
    setIdx: 1,
    sheetProblemIdx: 5,
    spec: 'Problem 1: A=(ellipse,rectangle), C=(triangle,circle), transform1=(scale_up,rotate_counterclockwise), transform2=(fill(green),fill(red))',
    answer: 1
  },
  {
    id: 'static-2',
    category: 'static',
    problemIdx: 1,
    globalId: 17,
    title: 'Static Problem 2',
    setIdx: 1,
    sheetProblemIdx: 6,
    spec: 'Problem 2: A=(circle,triangle), C=(rectangle,diamond), transform1=(scale_up,shear_horizontal), transform2=(fill(blue),fill(empty))',
    answer: 4
  },
  {
    id: 'static-3',
    category: 'static',
    problemIdx: 2,
    globalId: 18,
    title: 'Static Problem 3',
    setIdx: 1,
    sheetProblemIdx: 7,
    spec: 'Problem 3: A=(circle,star), C=(arrow,diamond), transform1=(reflect,shear_vertical), transform2=(fill(empty),fill(blue))',
    answer: 2
  },
  {
    id: 'static-4',
    category: 'static',
    problemIdx: 3,
    globalId: 19,
    title: 'Static Problem 4',
    setIdx: 1,
    sheetProblemIdx: 8,
    spec: 'Problem 4: A=(diamond,circle), C=(star,arrow), transform1=(reflect,shear_vertical), transform2=(fill(red),fill(empty))',
    answer: 4
  },
  {
    id: 'static-5',
    category: 'static',
    problemIdx: 4,
    globalId: 20,
    title: 'Static Problem 5',
    setIdx: 1,
    sheetProblemIdx: 9,
    spec: 'Problem 5: A=(star,circle), C=(hexagon,diamond), transform1=(reflect,shear_horizontal), transform2=(fill(yellow),fill(red))',
    answer: 4
  },
  {
    id: 'static-6',
    category: 'static',
    problemIdx: 5,
    globalId: 21,
    title: 'Static Problem 6',
    setIdx: 0,
    sheetProblemIdx: 0,
    spec: 'Problem 6: A=(ellipse,diamond), C=(circle,heart), transform1=(fill(empty),fill(yellow))',
    answer: 2
  },
  {
    id: 'static-7',
    category: 'static',
    problemIdx: 6,
    globalId: 22,
    title: 'Static Problem 7',
    setIdx: 0,
    sheetProblemIdx: 1,
    spec: 'Problem 7: A=(heart,star), C=(circle,diamond), transform1=(scale_down,shear_vertical)',
    answer: 4
  },
  {
    id: 'static-8',
    category: 'static',
    problemIdx: 7,
    globalId: 23,
    title: 'Static Problem 8',
    setIdx: 0,
    sheetProblemIdx: 2,
    spec: 'Problem 8: A=(circle,triangle), C=(star,hexagon), transform1=(fill(blue),fill(green))',
    answer: 2
  },
  {
    id: 'static-9',
    category: 'static',
    problemIdx: 8,
    globalId: 24,
    title: 'Static Problem 9',
    setIdx: 0,
    sheetProblemIdx: 3,
    spec: 'Problem 9: A=(rectangle,pentagon), C=(triangle,plus), transform1=(reflect,scale_down)',
    answer: 4
  },
  {
    id: 'static-10',
    category: 'static',
    problemIdx: 9,
    globalId: 25,
    title: 'Static Problem 10',
    setIdx: 0,
    sheetProblemIdx: 4,
    spec: 'Problem 10: A=(hexagon,plus), C=(star,rectangle), transform1=(shear_vertical,shear_horizontal)',
    answer: 3
  },
  {
    id: 'static-11',
    category: 'static',
    problemIdx: 10,
    globalId: 26,
    title: 'Static Problem 11',
    setIdx: 0,
    sheetProblemIdx: 5,
    spec: 'Problem 11: A=(heart,circle), C=(triangle,plus), transform1=(rotate_counterclockwise,shear_horizontal)',
    answer: 4
  },
  {
    id: 'static-12',
    category: 'static',
    problemIdx: 11,
    globalId: 27,
    title: 'Static Problem 12',
    setIdx: 0,
    sheetProblemIdx: 6,
    spec: 'Problem 12: A=(heart,pentagon), C=(plus,star), transform1=(rotate_counterclockwise,shear_horizontal)',
    answer: 2
  },
  {
    id: 'static-13',
    category: 'static',
    problemIdx: 12,
    globalId: 28,
    title: 'Static Problem 13',
    setIdx: 0,
    sheetProblemIdx: 7,
    spec: 'Problem 13: A=(star,hexagon), C=(diamond,arrow), transform1=(fill(yellow),fill(yellow))',
    answer: 3
  },
  {
    id: 'static-14',
    category: 'static',
    problemIdx: 13,
    globalId: 29,
    title: 'Static Problem 14',
    setIdx: 0,
    sheetProblemIdx: 8,
    spec: 'Problem 14: A=(circle,ellipse), C=(hexagon,plus), transform1=(fill(yellow),fill(yellow))',
    answer: 4
  },
  {
    id: 'static-15',
    category: 'static',
    problemIdx: 14,
    globalId: 30,
    title: 'Static Problem 15',
    setIdx: 0,
    sheetProblemIdx: 9,
    spec: 'Problem 15: A=(heart,circle), C=(diamond,hexagon), transform1=(scale_up,shear_horizontal)',
    answer: 1
  }
];

// ============================================================================
// 15 MIXED PROBLEMS (Dual-Coding: Animated Stage + Textual Explanations)
// ============================================================================
export const MIXED_BANK: CuratedProblem[] = [
  {
    id: 'mixed-1',
    category: 'mixed',
    problemIdx: 0,
    globalId: 31,
    title: 'Mixed Problem 1',
    setIdx: 1,
    sheetProblemIdx: 0,
    spec: 'Problem 1: A=(heart,circle), C=(pentagon,diamond), transform1=(rotate_counterclockwise,scale_up), transform2=(fill(red),fill(yellow))',
    answer: 1
  },
  {
    id: 'mixed-2',
    category: 'mixed',
    problemIdx: 1,
    globalId: 32,
    title: 'Mixed Problem 2',
    setIdx: 1,
    sheetProblemIdx: 1,
    spec: 'Problem 2: A=(diamond,star), C=(hexagon,plus), transform1=(rotate_counterclockwise,shear_horizontal), transform2=(fill(yellow),fill(red))',
    answer: 4
  },
  {
    id: 'mixed-3',
    category: 'mixed',
    problemIdx: 2,
    globalId: 33,
    title: 'Mixed Problem 3',
    setIdx: 1,
    sheetProblemIdx: 2,
    spec: 'Problem 3: A=(rectangle,diamond), C=(arrow,triangle), transform1=(shear_vertical,rotate_clockwise), transform2=(fill(red),fill(empty))',
    answer: 3
  },
  {
    id: 'mixed-4',
    category: 'mixed',
    problemIdx: 3,
    globalId: 34,
    title: 'Mixed Problem 4',
    setIdx: 1,
    sheetProblemIdx: 3,
    spec: 'Problem 4: A=(star,hexagon), C=(circle,arrow), transform1=(scale_down,shear_horizontal), transform2=(fill(red),fill(empty))',
    answer: 4
  },
  {
    id: 'mixed-5',
    category: 'mixed',
    problemIdx: 4,
    globalId: 35,
    title: 'Mixed Problem 5',
    setIdx: 1,
    sheetProblemIdx: 4,
    spec: 'Problem 5: A=(plus,diamond), C=(triangle,pentagon), transform1=(scale_down,shear_vertical), transform2=(fill(green),fill(blue))',
    answer: 2
  },
  {
    id: 'mixed-6',
    category: 'mixed',
    problemIdx: 5,
    globalId: 36,
    title: 'Mixed Problem 6',
    setIdx: 1,
    sheetProblemIdx: 5,
    spec: 'Problem 6: A=(ellipse,rectangle), C=(triangle,circle), transform1=(scale_up,rotate_counterclockwise), transform2=(fill(green),fill(red))',
    answer: 1
  },
  {
    id: 'mixed-7',
    category: 'mixed',
    problemIdx: 6,
    globalId: 37,
    title: 'Mixed Problem 7',
    setIdx: 1,
    sheetProblemIdx: 6,
    spec: 'Problem 7: A=(circle,triangle), C=(rectangle,diamond), transform1=(scale_up,shear_horizontal), transform2=(fill(blue),fill(empty))',
    answer: 4
  },
  {
    id: 'mixed-8',
    category: 'mixed',
    problemIdx: 7,
    globalId: 38,
    title: 'Mixed Problem 8',
    setIdx: 1,
    sheetProblemIdx: 7,
    spec: 'Problem 8: A=(circle,star), C=(arrow,diamond), transform1=(reflect,shear_vertical), transform2=(fill(empty),fill(blue))',
    answer: 2
  },
  {
    id: 'mixed-9',
    category: 'mixed',
    problemIdx: 8,
    globalId: 39,
    title: 'Mixed Problem 9',
    setIdx: 1,
    sheetProblemIdx: 8,
    spec: 'Problem 9: A=(diamond,circle), C=(star,arrow), transform1=(reflect,shear_vertical), transform2=(fill(red),fill(empty))',
    answer: 4
  },
  {
    id: 'mixed-10',
    category: 'mixed',
    problemIdx: 9,
    globalId: 40,
    title: 'Mixed Problem 10',
    setIdx: 1,
    sheetProblemIdx: 9,
    spec: 'Problem 10: A=(star,circle), C=(hexagon,diamond), transform1=(reflect,shear_horizontal), transform2=(fill(yellow),fill(red))',
    answer: 4
  },
  {
    id: 'mixed-11',
    category: 'mixed',
    problemIdx: 10,
    globalId: 41,
    title: 'Mixed Problem 11',
    setIdx: 0,
    sheetProblemIdx: 0,
    spec: 'Problem 11: A=(ellipse,diamond), C=(circle,heart), transform1=(fill(empty),fill(yellow))',
    answer: 2
  },
  {
    id: 'mixed-12',
    category: 'mixed',
    problemIdx: 11,
    globalId: 42,
    title: 'Mixed Problem 12',
    setIdx: 0,
    sheetProblemIdx: 1,
    spec: 'Problem 12: A=(heart,star), C=(circle,diamond), transform1=(scale_down,shear_vertical)',
    answer: 4
  },
  {
    id: 'mixed-13',
    category: 'mixed',
    problemIdx: 12,
    globalId: 43,
    title: 'Mixed Problem 13',
    setIdx: 0,
    sheetProblemIdx: 2,
    spec: 'Problem 13: A=(circle,triangle), C=(star,hexagon), transform1=(fill(blue),fill(green))',
    answer: 2
  },
  {
    id: 'mixed-14',
    category: 'mixed',
    problemIdx: 13,
    globalId: 44,
    title: 'Mixed Problem 14',
    setIdx: 0,
    sheetProblemIdx: 3,
    spec: 'Problem 14: A=(rectangle,pentagon), C=(triangle,plus), transform1=(reflect,scale_down)',
    answer: 4
  },
  {
    id: 'mixed-15',
    category: 'mixed',
    problemIdx: 14,
    globalId: 45,
    title: 'Mixed Problem 15',
    setIdx: 0,
    sheetProblemIdx: 4,
    spec: 'Problem 15: A=(hexagon,plus), C=(star,rectangle), transform1=(shear_vertical,shear_horizontal)',
    answer: 3
  }
];

// Utility: Sample n random items without replacement
export function sampleRandom<T>(array: T[], count: number): T[] {
  const copy = [...array];
  const result: T[] = [];
  for (let i = 0; i < count && copy.length > 0; i++) {
    const idx = Math.floor(Math.random() * copy.length);
    result.push(copy.splice(idx, 1)[0]);
  }
  return result;
}

// Utility: Fisher-Yates shuffle
export function shuffleArray<T>(array: T[]): T[] {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * Curates a 15-question experiment session for a participant:
 * - 5 Animated questions (sampled randomly from ANIMATED_BANK)
 * - 5 Static questions (sampled randomly from STATIC_BANK)
 * - 5 Mixed questions (sampled randomly from MIXED_BANK)
 * Interleaved randomly into a 15-trial sequence.
 */
export function curateParticipantSession(): CuratedProblem[] {
  const anim5 = sampleRandom(ANIMATED_BANK, 5);
  const static5 = sampleRandom(STATIC_BANK, 5);
  const mixed5 = sampleRandom(MIXED_BANK, 5);
  return shuffleArray([...anim5, ...static5, ...mixed5]);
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
