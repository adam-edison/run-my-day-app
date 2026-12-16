import type { ActorRefFrom, SnapshotFrom } from 'xstate';

import type {
  DayAndTimeHistoryApiInterface,
  DayAndTimeVersion,
} from '../day-and-time/day-and-time.domain';
import type { Routine } from '../routine/routine.domain';
import type { RoutineEditorApiInterface } from '../routine-editor/routine-editor.domain';
import type { MarkStepDoneResult } from '../task-editor/task-editor.domain';
import type { MarkStepDoneRequest } from '../task/task.domain';
import type { createRoutineRunMachine } from './routine-run.machine';

export interface RunStep {
  taskId: string;
  taskTitle: string;
  stepId: string;
  stepTitle: string;
  estimateSeconds: number;
}

export interface StepSave {
  request: MarkStepDoneRequest;
  stepTitle: string;
}

export type SaveNoteReason = 'deleted' | 'taskEnded' | 'refused';

export interface SaveNote {
  stepTitle: string;
  reason: SaveNoteReason;
}

export interface RoutineRunApis {
  routineApi: Pick<RoutineEditorApiInterface, 'getRoutine'>;
  taskApi: {
    markStepDone(request: MarkStepDoneRequest, signal: AbortSignal): Promise<MarkStepDoneResult>;
  };
  dayAndTimeApi: DayAndTimeHistoryApiInterface;
}

export interface RoutineRunClock {
  now(): Date;
}

interface RoutineRunInput {
  routineId: string;
  deviceTimeZone: string;
}

export interface RoutineRunContext extends RoutineRunInput {
  routineName: string;
  steps: RunStep[];
  currentIndex: number;
  currentStartedAt: number;
  saves: StepSave[];
  notes: SaveNote[];
  retryCount: number;
}

export type RoutineRunEvent =
  | { type: 'loaded'; routine: Routine; dayAndTimeHistory: DayAndTimeVersion[] }
  | { type: 'loadRefused' }
  | { type: 'loadFailed' }
  | { type: 'retried' }
  | { type: 'doneConfirmed' }
  | { type: 'saved' }
  | { type: 'saveRefused'; reason: SaveNoteReason }
  | { type: 'saveUnconfirmed' };

export interface RoutineRunMachineTypes {
  context: RoutineRunContext;
  events: RoutineRunEvent;
  input: RoutineRunInput;
}

export interface RoutineRunPieceInput {
  context: RoutineRunContext;
  event: RoutineRunEvent;
}

export type RoutineRunPhase = 'loading' | 'loadFailed' | 'notFound' | 'running' | 'complete';

export interface RoutineRunState {
  phase: RoutineRunPhase;
  routineName: string;
  steps: RunStep[];
  currentIndex: number;
  currentEndsAt: number;
  isRetryingSave: boolean;
  notes: SaveNote[];
}

export type RoutineRunActor = ActorRefFrom<ReturnType<typeof createRoutineRunMachine>>;

export type RoutineRunSnapshot = SnapshotFrom<ReturnType<typeof createRoutineRunMachine>>;
