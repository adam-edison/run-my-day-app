import type { RoutineRunState } from './routine-run.domain';

export type StoppableRun = Pick<
  RoutineRunState,
  | 'name'
  | 'steps'
  | 'currentIndex'
  | 'viewEndsAt'
  | 'blockEndsAt'
  | 'bufferMinutes'
  | 'nextBlock'
  | 'currentCountsFrom'
  | 'currentEndsAt'
  | 'pausedAt'
  | 'isOvertime'
>;

export interface RunStopNote {
  blockName: string;
  stopText: string;
  needText: string;
}
