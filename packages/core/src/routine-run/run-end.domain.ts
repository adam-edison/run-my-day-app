import type { RoutineRunState } from './routine-run.domain';
import type { RunStep } from './run-step.domain';

export type RunEndState = Pick<
  RoutineRunState,
  'runId' | 'steps' | 'currentIndex' | 'currentEndsAt' | 'viewEndsAt' | 'pausedAt' | 'background'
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
