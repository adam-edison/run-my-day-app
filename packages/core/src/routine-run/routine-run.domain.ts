import type { SnapshotFrom } from 'xstate';

import type {
  DayAndTimeHistoryApiInterface,
  DayAndTimeVersion,
} from '../day-and-time/day-and-time.domain';
import type { Routine } from '../routine/routine.domain';
import type { RoutineEditorApiInterface } from '../routine-editor/routine-editor.domain';
import type { TaskEditorApiInterface } from '../task-editor/task-editor.domain';
import type { MarkStepDoneRequest } from '../task/task.domain';
import type { createRoutineRunMachine } from './routine-run.machine';
import type { RunLogApiInterface, StepRunRecord } from './run-record.domain';

export interface RunStep {
  taskId: string;
  taskTitle: string;
  stepId: string;
  stepTitle: string;
  estimateSeconds: number;
  totalEstimateSeconds: number;
  timeSpentSeconds: number;
  waitForDone: boolean;
}

export interface StepSave {
  request: MarkStepDoneRequest;
  stepTitle: string;
}

interface InterruptRequest {
  id: string;
  stepId: string;
  timeSpentSeconds: number;
  routineId: string;
  runId: string;
  routineName: string;
  completedSteps: number;
}

export interface StepInterrupt {
  request: InterruptRequest;
  stepTitle: string;
}

export type SaveNoteReason = 'deleted' | 'taskEnded' | 'refused' | 'unconfirmed';

export interface SaveNote {
  stepTitle: string;
  reason: SaveNoteReason;
}

export interface RoutineRunApis {
  routineApi: Pick<RoutineEditorApiInterface, 'getRoutine'> & {
    pauseRun(request: { id: string }, signal: AbortSignal): Promise<unknown>;
    resumeRun(request: { id: string }, signal: AbortSignal): Promise<unknown>;
  };
  taskApi: Pick<TaskEditorApiInterface, 'markStepDone' | 'interruptStep'>;
  dayAndTimeApi: DayAndTimeHistoryApiInterface;
  runLogApi: RunLogApiInterface;
}

export interface RoutineRunClock {
  now(): Date;
}

interface RoutineRunInput {
  runId: string;
  routineId: string;
  deviceTimeZone: string;
}

export interface RoutineRunContext extends RoutineRunInput {
  routineName: string;
  timeZone: string;
  steps: RunStep[];
  currentIndex: number;
  currentStartedAt: number;
  runStartedAt: string;
  stepRuns: StepRunRecord[];
  pausedLeft: number | null;
  saves: StepSave[];
  interrupts: StepInterrupt[];
  notes: SaveNote[];
}

export type RoutineRunEvent =
  | { type: 'loaded'; routine: Routine; dayAndTimeHistory: DayAndTimeVersion[] }
  | { type: 'loadRefused' }
  | { type: 'loadFailed' }
  | { type: 'retried' }
  | { type: 'doneConfirmed' }
  | { type: 'pauseToggled' }
  | { type: 'stopConfirmed' }
  | { type: 'saved' }
  | { type: 'saveRefused'; reason: SaveNoteReason }
  | { type: 'interrupted' }
  | { type: 'interruptRefused'; reason: SaveNoteReason };

export interface RoutineRunMachineTypes {
  context: RoutineRunContext;
  events: RoutineRunEvent;
  input: RoutineRunInput;
}

export interface RoutineRunPieceInput {
  context: RoutineRunContext;
  event: RoutineRunEvent;
}

export type RoutineRunPhase =
  'loading' | 'loadFailed' | 'notFound' | 'running' | 'paused' | 'stopped' | 'complete';

export interface RoutineRunState {
  phase: RoutineRunPhase;
  routineName: string;
  steps: RunStep[];
  currentIndex: number;
  currentEndsAt: number;
  pausedLeft: number | null;
  isOvertime: boolean;
  timeZone: string;
  notes: SaveNote[];
}

export type RoutineRunSnapshot = SnapshotFrom<ReturnType<typeof createRoutineRunMachine>>;
