import type { RoutineRunContext } from './routine-run.domain';

export type PausedStep = Pick<
  RoutineRunContext,
  'steps' | 'currentIndex' | 'pausedAt' | 'pauseSeconds' | 'pausedMilliseconds' | 'pauseChanges'
>;
