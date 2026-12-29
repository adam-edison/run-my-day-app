import type { RoutineRunState } from './routine-run.domain';
import type { RunStep } from './saved-run.domain';

export interface RunBarState extends Pick<
  RoutineRunState,
  'currentIndex' | 'currentEndsAt' | 'pausedAt' | 'isOvertime'
> {
  steps: Pick<RunStep, 'estimateSeconds'>[];
}

export interface RunBarTime {
  text: string;
  label: string;
  fillPercent: number;
}

export interface RunBarStep {
  stepTitle: string;
  time: RunBarTime;
}
