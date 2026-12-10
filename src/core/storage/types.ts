import { AoiMetric, GazePoint, Fixation, BoundaryRect, GazeQualityStats } from '../gaze/types';
import { GazeJourneyEvent, HintJourneySummary } from '../gaze/journey-types';
import { UploadedProblem } from '../geometry/hint-builder';

export type ProblemCondition = 'static' | 'animated' | 'mixed';

export interface UploadedProblemSet {
  id: string;
  name: string;
  questionsFileName?: string;
  answersFileName?: string;
  createdAt: string;
  updatedAt: string;
  problems: UploadedProblem[];
  warnings: string[];
  questionsText: string;
  answersText: string;
}

export interface TrialData {
  idx: number;
  problemIdx: number;
  condition: ProblemCondition;
  choice: number | null;
  answer: number;
  correct: boolean;
  timeMs: number;
  hintsUsed: number;
  aoi?: Record<string, AoiMetric>;
  samples?: GazePoint[];
  fixations?: Fixation[];
  boundaries?: Record<string, BoundaryRect>;
  journeyEvents?: GazeJourneyEvent[];
  hintJourneys?: HintJourneySummary[];
  gazeQuality?: GazeQualityStats;
}

export type ConditionSurveyMap<T> = Partial<Record<ProblemCondition, T>>;

export interface SurveyRatings {
  mentalEffort?: number;
  mentalEffortByCondition?: ConditionSurveyMap<number>;
  tlx?: Record<string, number>;
  tlxByCondition?: ConditionSurveyMap<Record<string, number>>;
  agency?: Record<string, number>;
  agencyByCondition?: ConditionSurveyMap<Record<string, number>>;
  sus?: Record<string, number>;
  susByCondition?: ConditionSurveyMap<Record<string, number>>;
  comments?: string;
}

export interface StudyConfig {
  mainSet: number;
  mainQuestions: number[];
  transferSet: number;
  transferQuestions: number[];
  hintWindows: number[];
  animSeconds: number;
  feedback: boolean;
  activeProblemSetId?: string | null;
}

export interface ExperimentSession {
  id: string;
  mode: 'static' | 'animation' | 'randomise' | 'curated';
  createdAt: string;
  completedAt?: string;
  eyeTracking: boolean;
  device: {
    type: string;
    w: number;
    h: number;
    touch: boolean;
  };
  config: StudyConfig;
  curatedProblems?: any[];
  trials: TrialData[];
  survey: SurveyRatings;
  driveFolderUrl?: string;
}
