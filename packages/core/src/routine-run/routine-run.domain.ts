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
import type { TooLongStep } from '../task-view/task-view-limit.domain';
import type { BackgroundTask, TaskPlacement } from './background-task.domain';
import type { CompletedInnerRun, InnerRun, RunIdsInterface } from './inner-run.domain';
import type { RunViewApiInterface, ViewTasks } from './run-place.domain';
import type { createRoutineRunMachine } from './routine-run.machine';
import type {
  InnerRunRecord,
  PauseChange,
  RunLogApiInterface,
  StepExtension,
} from './run-record.domain';
import type { DeviceRuns } from '../running-device/running-device.domain';
import type { Downtime, RunPlace, RunStep, SavedRun } from './saved-run.domain';
import type { RunContent, RunSource } from './run-source.domain';

export type SaveNoteReason = 'deleted' | 'taskEnded' | 'refused' | 'unconfirmed';

export interface SaveNote {
  stepTitle: string;
  reason: SaveNoteReason;
}

export interface RunStoreInterface {
  readRuns(): Promise<DeviceRuns>;
  readNewestRuns(): Promise<DeviceRuns>;
  takeRuns(takenAt: number): Promise<void>;
  saveRun(run: SavedRun): Promise<void>;
  removeRun(runId: string): Promise<void>;
  saveBackgroundTasks(tasks: BackgroundTask[]): Promise<void>;
}

export interface RoutineRunApis {
  routineApi: Pick<RoutineEditorApiInterface, 'getRoutine'> & RunViewApiInterface;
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
  places: RunPlace[];
  pauseSeconds: number | null;
  pauseChanges: PauseChange[];
  downtimes: Downtime[];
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
  | { type: 'tasksChanged' }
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
  | { type: 'viewTasksLoaded'; views: ViewTasks[]; dayAndTimeHistory: DayAndTimeVersion[] }
  | { type: 'viewTasksFailed' }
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
  tooLongSteps: TooLongStep[];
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
