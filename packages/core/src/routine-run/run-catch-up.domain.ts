import type { RoutineRunContext } from './routine-run.domain';

export type PausedAhead = Pick<
  RoutineRunContext,
  | 'steps'
  | 'currentIndex'
  | 'currentStartedAt'
  | 'isStepStarted'
  | 'pausedAt'
  | 'pauseSeconds'
  | 'pausesAt'
  | 'pausedMilliseconds'
  | 'extendedMilliseconds'
  | 'pauseChanges'
>;
