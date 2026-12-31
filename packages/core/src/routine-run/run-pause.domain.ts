import type { RoutineRunContext } from './routine-run.domain';

export type PausedStep = Pick<
  RoutineRunContext,
  | 'steps'
  | 'currentIndex'
  | 'currentStartedAt'
  | 'isStepStarted'
  | 'pausedAt'
  | 'pauseSeconds'
  | 'pausedMilliseconds'
  | 'pauseChanges'
>;
