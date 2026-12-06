import { AoiMetric, GazePoint, Fixation, BoundaryRect } from '../gaze/types';
import { GazeJourneyEvent, HintJourneySummary } from '../gaze/journey-types';

export type ProblemCondition = 'static' | 'animated' | 'mixed';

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
}
