import type { ListScreenPhase } from '../list-screen/list-screen.domain';
import type { CreateRoutineRequest, Routine, RoutineRejection } from '../routine/routine.domain';

export type CreateRoutineResult =
  { type: 'created'; routine: Routine } | { type: 'rejected'; rejection: RoutineRejection };

export interface RoutineApiInterface {
  listRoutines(signal: AbortSignal): Promise<Routine[]>;
  createRoutine(request: CreateRoutineRequest, signal: AbortSignal): Promise<CreateRoutineResult>;
}

export interface RoutineScreenEffects {
  clearName(): void;
}

export interface RoutineScreenState {
  phase: ListScreenPhase;
  routines: Routine[];
  name: string;
  nameError: string | null;
  saveRejection: RoutineRejection | null;
}
