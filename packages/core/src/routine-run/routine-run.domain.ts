import type { SnapshotFrom } from 'xstate';

import type {
  DayAndTimeHistoryApiInterface,
  DayAndTimeVersion,
} from '../day-and-time/day-and-time.domain';
import type { RoutineAnnouncements } from '../routine/routine.domain';
import type { RoutineEditorApiInterface } from '../routine-editor/routine-editor.domain';
import type {
  TaskEditorApiInterface,
  TaskEditorRejection,
} from '../task-editor/task-editor-api.domain';
import type { MarkStepDoneRequest } from '../task/task-request.domain';
import type { BackgroundTask, TaskOrigin, TaskPlacement } from './background-task.domain';
import type { CompletedInnerRun, InnerRun, RunIdsInterface } from './inner-run.domain';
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

export interface RunRoutine extends RoutineAnnouncements {
  key: string;
  name: string;
  routineId?: string;
  runId?: string;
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
  runsInBackground?: boolean;
  loopNumber: number;
  loopCount: number;
  group: RunGroup | null;
  announcesStart?: boolean;
  announcesResuming?: boolean;
  isResumed?: boolean;
  returned?: { origin: TaskOrigin; skippedStepIds: string[] };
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

export interface SavedRun extends RoutineAnnouncements {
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
  awayTaskIds?: string[];
  stoppedTaskIds?: string[];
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
  readBackgroundTasks(): Promise<BackgroundTask[]>;
  saveBackgroundTasks(tasks: BackgroundTask[]): Promise<void>;
}

export interface RoutineRunApis {
  routineApi: Pick<RoutineEditorApiInterface, 'getRoutine'>;
  taskApi: Pick<TaskEditorApiInterface, 'getTask' | 'markStepDone'>;
  dayAndTimeApi: DayAndTimeHistoryApiInterface;
  runLogApi: RunLogApiInterface;
  runStore: RunStoreInterface;
  ids: RunIdsInterface;
}

export interface RoutineRunClock {
  now(): Date;
}

export interface RoutineRunInput {
  deviceTimeZone: string;
  runId: string;
  source: RunSource;
  savedRun: SavedRun | null;
  isStartRecorded?: boolean;
  busyTaskIds?: string[];
}

export interface RoutineRunContext extends Omit<SavedRun, 'savedAt'> {
  deviceTimeZone: string;
  pauseSeconds: number | null;
  pauseChanges: PauseChange[];
  extendedMilliseconds: number;
  extensions: StepExtension[];
  skippedIndexes: number[];
  awayTaskIds: string[];
  stoppedTaskIds: string[];
  busyTaskIds: string[];
  innerRuns: InnerRun[];
  innerRunRecords: InnerRunRecord[];
  completedInnerRuns: CompletedInnerRun[];
  isRestored: boolean;
  isStartRecorded: boolean;
  notes: SaveNote[];
}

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
  | ({ type: 'tasksPlaced' } & TaskPlacement)
  | { type: 'loaded'; content: RunContent; dayAndTimeHistory: DayAndTimeVersion[] }
  | { type: 'loadRefused' }
  | { type: 'loadFailed' }
  | { type: 'saved' }
  | { type: 'saveRefused'; reason: SaveNoteReason };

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
  | 'idle'
  | 'loading'
  | 'loadFailed'
  | 'notFound'
  | 'running'
  | 'paused'
  | 'waiting'
  | 'stopped'
  | 'complete';

export interface RoutineRunState extends RoutineAnnouncements {
  phase: RoutineRunPhase;
  runId: string;
  source: RunSource;
  name: string;
  steps: RunStep[];
  currentIndex: number;
  skippedIndexes: number[];
  currentStartedAt: number;
  currentCountsFrom: number;
  currentEndsAt: number;
  pausedAt: number | null;
  pauseSeconds: number | null;
  isOvertime: boolean;
  timeZone: string;
  notes: SaveNote[];
  openTaskIds: string[];
  completedInnerRuns: CompletedInnerRun[];
  background: BackgroundTask[];
}

export type RunEnding = 'stopped' | 'ended' | 'complete';

export type RoutineRunSnapshot = SnapshotFrom<ReturnType<typeof createRoutineRunMachine>>;
