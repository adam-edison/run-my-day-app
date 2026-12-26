import type { Routine, RoutineCreateApiInterface } from '../routine/routine.domain';

export interface RoutineApiInterface extends RoutineCreateApiInterface {
  listRoutines(signal: AbortSignal): Promise<Routine[]>;
}

type RoutineScreenPhase = 'loading' | 'loadFailed' | 'ready';

interface RoutineScreenContext {
  routines: Routine[];
}

export interface RoutineScreenState extends RoutineScreenContext {
  phase: RoutineScreenPhase;
}

export type RoutineScreenEvent =
  { type: 'refreshed' } | { type: 'loaded'; routines: Routine[] } | { type: 'loadFailed' };

export interface RoutineScreenMachineTypes {
  context: RoutineScreenContext;
  events: RoutineScreenEvent;
}

export interface RoutineScreenPieceInput {
  context: RoutineScreenContext;
  event: RoutineScreenEvent;
}
