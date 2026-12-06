import { ProblemCondition } from '../../../core/storage/types';

export interface ConditionCardMeta {
  id: ProblemCondition;
  title: string;
  subtitle: string;
  icon: string;
  accentColor: string;
}

export const CONDITION_CARDS: ConditionCardMeta[] = [
  {
    id: 'static',
    title: 'Static',
    subtitle: 'Textual Clues',
    icon: 'i-puzzle-static',
    accentColor: '#38bdf8'
  },
  {
    id: 'animated',
    title: 'Animated',
    subtitle: 'Morphing Clues',
    icon: 'i-puzzle-anim',
    accentColor: '#a855f7'
  },
  {
    id: 'mixed',
    title: 'Mixed',
    subtitle: 'Dual-Coding Clues',
    icon: 'i-puzzle-mixed',
    accentColor: '#22c55e'
  }
];
