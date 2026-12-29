import type { RoutineRunState, RunStep } from './routine-run.domain';

export type RunEndState = Pick<
  RoutineRunState,
  'runId' | 'steps' | 'currentIndex' | 'currentEndsAt' | 'pausedAt' | 'background'
>;

export interface ExpectedReturn {
  endsAt: number;
  steps: RunStep[];
  isAwaited: boolean;
}

export interface ExpectedPlay {
  time: number;
  stepsLeft: RunStep[];
  returns: ExpectedReturn[];
}
