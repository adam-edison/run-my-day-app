import type { SnapshotFrom } from 'xstate';

import type {
  DayAndTimeHistoryApiInterface,
  DayAndTimeVersion,
} from '../day-and-time/day-and-time.domain';
import type { RoutineEditorApiInterface } from '../routine-editor/routine-editor.domain';
import type {
  TaskEditorApiInterface,
  TaskEditorRejection,
} from '../task-editor/task-editor-api.domain';
import type { Task } from '../task/task.domain';
import type { MarkStepDoneRequest } from '../task/task-request.domain';
import type { createRoutineRunMachine } from './routine-run.machine';
import type {
  InnerRunRecord,
  PauseChange,
  RoutineRunFields,
  RunLogApiInterface,
  StepExtension,
  StepRunRecord,
} from './run-record.domain';
import type { RunContent, RunSource } from './run-source.domain';

export interface RunGroup {
  id: string;
  name: string;
  roundNumber: number;
  roundCount: number;
  estimateSeconds: number;
}

export interface RunRoutine {
  key: string;
  name: string;
  routineId?: string;
  runId?: string;
}

export interface InnerRun {
  run: RoutineRunFields;
  earlierStepRunCount: number;
}

export interface PlayedTask {
  entryKey: string;
  routines: RunRoutine[];
  task: Task;
}

export interface RunStep {
  entryKey: string;
  routines: RunRoutine[];
  taskId: string;
  taskTitle: string;
  completionCount: number;
  stepId: string;
  stepTitle: string;
  estimateSeconds: number;
  waitForDone: boolean;
  loopNumber: number;
  loopCount: number;
  group: RunGroup | null;
}

export interface StepSave {
  request: MarkStepDoneRequest;
  stepTitle: string;
}

export interface StepEnd {
  outcome: StepRunRecord['outcome'];
  realSeconds: number;
  endedAt: number;
}

export type SaveNoteReason = 'deleted' | 'taskEnded' | 'refused' | 'unconfirmed';

export interface SaveNote {
  stepTitle: string;
  reason: SaveNoteReason;
}

export interface SavedRun {
  runId: string;
  source: RunSource;
  name: string;
  timeZone: string;
  steps: RunStep[];
  currentIndex: number;
  currentStartedAt: number;
  pausedAt: number | null;
  pauseSeconds?: number | null;
  pausedMilliseconds: number;
  extendedMilliseconds?: number;
  runStartedAt: string;
  stepRuns: StepRunRecord[];
  pauseChanges?: PauseChange[];
  extensions?: StepExtension[];
  skippedIndexes?: number[];
  innerRuns?: InnerRun[];
  innerRunRecords?: InnerRunRecord[];
  saves: StepSave[];
  savedAt: number;
}

type RunSavedWithoutSource = Omit<SavedRun, 'source' | 'name'> & RoutineRunFields;

export type StoredRun = SavedRun | RunSavedWithoutSource;

export interface RunStoreInterface {
  readRuns(): Promise<StoredRun[]>;
  saveRun(run: SavedRun): Promise<void>;
  removeRun(runId: string): Promise<void>;
}

export interface RoutineRunApis {
  routineApi: Pick<RoutineEditorApiInterface, 'getRoutine'>;
  taskApi: Pick<TaskEditorApiInterface, 'getTask' | 'markStepDone'>;
  dayAndTimeApi: DayAndTimeHistoryApiInterface;
  runLogApi: RunLogApiInterface;
  runStore: RunStoreInterface;
  ids: RunIdsInterface;
}

export interface RunIdsInterface {
  createId(): string;
}

export interface RoutineRunClock {
  now(): Date;
}

export interface RoutineRunInput {
  deviceTimeZone: string;
  runId: string;
  source: RunSource;
  savedRun: SavedRun | null;
}

export interface RoutineRunContext extends Omit<SavedRun, 'savedAt'> {
  deviceTimeZone: string;
  pauseSeconds: number | null;
  pauseChanges: PauseChange[];
  extendedMilliseconds: number;
  extensions: StepExtension[];
  skippedIndexes: number[];
  innerRuns: InnerRun[];
  innerRunRecords: InnerRunRecord[];
  isRestored: boolean;
  notes: SaveNote[];
}

export type PausedStep = Pick<
  RoutineRunContext,
  'steps' | 'currentIndex' | 'pausedAt' | 'pauseSeconds' | 'pausedMilliseconds' | 'pauseChanges'
>;

export type RunCommand =
  | { type: 'pageHidden' }
  | { type: 'retried' }
  | { type: 'doneConfirmed' }
  | { type: 'stepSkipped' }
  | { type: 'taskSkipped' }
  | { type: 'paused'; lengthSeconds?: number }
  | { type: 'resumed' }
  | { type: 'extended'; addedSeconds: number }
  | { type: 'stopConfirmed' }
  | { type: 'noteClosed' }
  | { type: 'stepRefused'; stepId: string; rejection: TaskEditorRejection };

export type RoutineRunEvent =
  | RunCommand
  | { type: 'loaded'; content: RunContent; dayAndTimeHistory: DayAndTimeVersion[] }
  | { type: 'loadRefused' }
  | { type: 'loadFailed' }
  | { type: 'saved' }
  | { type: 'saveRefused'; reason: SaveNoteReason };

export type RunPlan = Pick<RoutineRunContext, 'steps' | 'saves'>;

export type InnerRunContents = Pick<RoutineRunContext, 'innerRuns' | 'innerRunRecords'>;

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
  'idle' | 'loading' | 'loadFailed' | 'notFound' | 'running' | 'paused' | 'stopped' | 'complete';

export interface RoutineRunState {
  phase: RoutineRunPhase;
  source: RunSource;
  name: string;
  steps: RunStep[];
  currentIndex: number;
  skippedIndexes: number[];
  currentCountsFrom: number;
  currentEndsAt: number;
  pausedAt: number | null;
  pauseSeconds: number | null;
  isOvertime: boolean;
  timeZone: string;
  notes: SaveNote[];
}

export type RunEnding = 'stopped' | 'ended' | 'complete';

export type RoutineRunSnapshot = SnapshotFrom<ReturnType<typeof createRoutineRunMachine>>;

export interface RunBarState extends Pick<
  RoutineRunState,
  'currentIndex' | 'currentEndsAt' | 'pausedAt' | 'isOvertime'
> {
  steps: Pick<RunStep, 'estimateSeconds'>[];
}

export interface RunBarTime {
  text: string;
  label: string;
  fillPercent: number;
}
