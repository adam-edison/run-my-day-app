import type { SnapshotFrom } from 'xstate';

import type { DayAndTimeHistoryApiInterface } from '../day-and-time/day-and-time.domain';
import type { RoutineSettings } from '../routine/routine.domain';
import type { RoutineEditorApiInterface } from '../routine-editor/routine-editor.domain';
import type {
  RunStepApiInterface,
  TaskEditorApiInterface,
} from '../task-editor/task-editor-api.domain';
import type { BlockScreenApis } from '../block-screen/block-screen.domain';
import type { DeviceRuns } from '../running-device/running-device.domain';
import type { BackgroundTask } from './background-task.domain';
import type { EventMemory } from './event-memory.domain';
import type { CompletedInnerRun, InnerRun, RunIdsInterface } from './inner-run.domain';
import type {
  BlockContents,
  BlockStepEnd,
  NextBlock,
  RunBlockAnnouncements,
} from './run-block.domain';
import type { RoutineRunEvent } from './routine-run-event.domain';
import type { createRoutineRunMachine } from './routine-run.machine';
import type {
  InnerRunRecord,
  PauseChange,
  RunLogApiInterface,
  StepExtension,
  StepRunRecord,
} from './run-record.domain';
import type { SaveNote } from './run-save.domain';
import type { RunSource } from './run-source.domain';
import type { RunStep } from './run-step.domain';
import type { SavedRun } from './saved-run.domain';

export interface StepEnd extends BlockStepEnd {
  outcome: StepRunRecord['outcome'];
  stopReason?: StepRunRecord['stopReason'];
}

export type OwnedByRoutine<Item> = Item & { routineRunId?: string };

export interface RunStoreInterface {
  readRuns(): Promise<DeviceRuns>;
  readNewestRuns(): Promise<DeviceRuns>;
  takeRuns(takenAt: number): Promise<void>;
  saveRun(run: SavedRun): Promise<void>;
  removeRun(runId: string): Promise<void>;
  saveBackgroundTasks(tasks: BackgroundTask[]): Promise<void>;
  saveEventMemory(memory: EventMemory): Promise<void>;
}

export interface RoutineRunApis {
  routineApi: Pick<RoutineEditorApiInterface, 'getRoutine'>;
  taskApi: Pick<TaskEditorApiInterface, 'getTask'> & RunStepApiInterface;
  blockApis: BlockScreenApis;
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
  nextBlock?: NextBlock | null;
  heldFrom?: number | null;
}

export interface RoutineRunContext
  extends Omit<SavedRun, 'savedAt' | 'block' | 'nextBlock'>, BlockContents {
  deviceTimeZone: string;
  nextBlock: NextBlock | null;
  isStepStarted: boolean;
  pauseSeconds: number | null;
  pausesAt: number | null;
  pauseChanges: OwnedByRoutine<PauseChange>[];
  extendedMilliseconds: number;
  extensions: OwnedByRoutine<StepExtension>[];
  skippedIndexes: number[];
  awayTaskIds: string[];
  stoppedTaskIds: string[];
  busyTaskIds: string[];
  innerRuns: InnerRun[];
  innerRunRecords: InnerRunRecord[];
  completedInnerRuns: CompletedInnerRun[];
  backgroundEndTimes: number[];
  isEndedInPause: boolean;
  isRestored: boolean;
  isContinued: boolean;
  isStartRecorded: boolean;
  notes: SaveNote[];
}

export type RunWithSteps = Pick<RoutineRunContext, 'runId' | 'steps' | 'currentIndex'>;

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

export interface RoutineRunState extends RoutineSettings {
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
  viewEndsAt: number;
  pausedAt: number | null;
  pauseSeconds: number | null;
  isOvertime: boolean;
  timeZone: string;
  notes: SaveNote[];
  openTaskIds: string[];
  completedInnerRuns: CompletedInnerRun[];
  background: BackgroundTask[];
  blockEndsAt: number | null;
  bufferMinutes: number;
  blockAnnouncements: RunBlockAnnouncements | null;
  isBlockRepeating: boolean;
  nextBlock: NextBlock | null;
}

export type RunEnding = 'stopped' | 'ended' | 'complete';

export type RoutineRunSnapshot = SnapshotFrom<ReturnType<typeof createRoutineRunMachine>>;
