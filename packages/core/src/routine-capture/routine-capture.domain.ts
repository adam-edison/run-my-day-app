import type {
  CreateRoutineRequest,
  RoutineRejection,
  RoutineSaveEvent,
} from '../routine/routine.domain';

export interface CapturedRoutine {
  id: string;
  isEditorWanted: boolean;
}

export interface RoutineCaptureEffects {
  finishCapture(routine: CapturedRoutine): void;
  refreshRoutines(): void;
}

export interface RoutineCaptureContext {
  request: CreateRoutineRequest;
  isEditorWanted: boolean;
  unconfirmedRequest: CreateRoutineRequest | null;
  isSaveUnconfirmed: boolean;
  nameError: string | null;
  saveRejection: RoutineRejection | null;
}

type RoutineCaptureEvent =
  | { type: 'nameChanged' }
  | { type: 'submitted'; name: string; operationId: string; isEditorWanted: boolean }
  | RoutineSaveEvent;

export interface RoutineCaptureMachineTypes {
  context: RoutineCaptureContext;
  events: RoutineCaptureEvent;
}

export interface RoutineCapturePieceInput {
  context: RoutineCaptureContext;
  event: RoutineCaptureEvent;
}

export const initialRoutineCaptureContents: RoutineCaptureContext = {
  request: { name: '' },
  isEditorWanted: false,
  unconfirmedRequest: null,
  isSaveUnconfirmed: false,
  nameError: null,
  saveRejection: null,
};
