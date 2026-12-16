import type {
  CreateRoutineRequest,
  Routine,
  RoutineCreateApiInterface,
  RoutineRejection,
  RoutineSaveEvent,
} from '../routine/routine.domain';

export interface RoutineApiInterface extends RoutineCreateApiInterface {
  listRoutines(signal: AbortSignal): Promise<Routine[]>;
}

export interface RoutineScreenEffects {
  clearName(): void;
}

type RoutineScreenPhase = 'loading' | 'loadFailed' | 'ready' | 'saving' | 'saveUnconfirmed';

interface RoutineScreenContents {
  routines: Routine[];
  nameError: string | null;
  saveRejection: RoutineRejection | null;
}

export interface RoutineScreenState extends RoutineScreenContents {
  phase: RoutineScreenPhase;
  name: string;
}

export interface RoutineScreenContext extends RoutineScreenContents {
  request: CreateRoutineRequest;
  isRefreshWaiting: boolean;
}

export type RoutineScreenEvent =
  | { type: 'nameChanged' }
  | { type: 'submitted'; name: string }
  | { type: 'refreshed' }
  | { type: 'loaded'; routines: Routine[] }
  | { type: 'loadFailed' }
  | RoutineSaveEvent;

export interface RoutineScreenMachineTypes {
  context: RoutineScreenContext;
  events: RoutineScreenEvent;
}

export interface RoutineScreenPieceInput {
  context: RoutineScreenContext;
  event: RoutineScreenEvent;
}

export const initialRoutineScreenContents: RoutineScreenContext = {
  routines: [],
  request: { name: '' },
  nameError: null,
  saveRejection: null,
  isRefreshWaiting: false,
};
