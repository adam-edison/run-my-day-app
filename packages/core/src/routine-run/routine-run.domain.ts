import type { SnapshotFrom } from 'xstate';

import type { DayAndTimeHistoryApiInterface } from '../day-and-time/day-and-time.domain';
import type { RoutineEditorApiInterface } from '../routine-editor/routine-editor.domain';
import type {
  RunStepApiInterface,
  TaskEditorApiInterface,
} from '../task-editor/task-editor-api.domain';
import type { BlockScreenApis } from '../block-screen/block-screen.domain';
import type { BackgroundTask, TaskOrigin } from './background-task.domain';
import type { EventMemory } from './event-memory.domain';
import type { InnerRun, RunIdsInterface } from './inner-run.domain';
import type { BlockContents, NextBlock, RunBlock } from './run-block.domain';
import type { RoutineRunEvent } from './routine-run-event.domain';
import type { createRoutineRunMachine } from './routine-run.machine';
import type {
  InnerRunRecord,
  PauseChange,
  RoutineRunFields,
  RunLogApiInterface,
  StepExtension,
  StepRunRecord,
} from './run-record.domain';
import type { SaveNote, StepSave } from './run-save.domain';
import type { RunSource } from './run-source.domain';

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
  isInBlock?: boolean;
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
  elapsedSeconds?: number;
  waitForDone: boolean;
  runsInBackground?: boolean;
  loopNumber: number;
  loopCount: number;
  group: RunGroup | null;
  returned?: { origin: TaskOrigin; skippedStepIds: string[] };
}

export interface StepEnd {
  outcome: StepRunRecord['outcome'];
  realSeconds: number;
  endedAt: number;
}

export type OwnedByRoutine<Item> = Item & { routineRunId?: string };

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
  isStepStarted?: boolean;
  block?: RunBlock | null;
  stepRuns: OwnedByRoutine<StepRunRecord>[];
  pauseChanges?: OwnedByRoutine<PauseChange>[];
  extensions?: OwnedByRoutine<StepExtension>[];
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
  readEventMemory(): Promise<EventMemory>;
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
}

export interface RoutineRunContext extends Omit<SavedRun, 'savedAt' | 'block'>, BlockContents {
  deviceTimeZone: string;
  nextBlock: NextBlock | null;
  isStepStarted: boolean;
  pauseSeconds: number | null;
  pauseChanges: OwnedByRoutine<PauseChange>[];
  extendedMilliseconds: number;
  extensions: OwnedByRoutine<StepExtension>[];
  skippedIndexes: number[];
  awayTaskIds: string[];
  stoppedTaskIds: string[];
  busyTaskIds: string[];
  innerRuns: InnerRun[];
  innerRunRecords: InnerRunRecord[];
  isRestored: boolean;
  isStartRecorded: boolean;
  notes: SaveNote[];
}

export type PausedStep = Pick<
  RoutineRunContext,
  | 'steps'
  | 'currentIndex'
  | 'currentStartedAt'
  | 'isStepStarted'
  | 'pausedAt'
  | 'pauseSeconds'
  | 'pausedMilliseconds'
  | 'pauseChanges'
>;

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
  | 'notFitting'
  | 'stopped'
  | 'complete';

export interface RoutineRunState {
  phase: RoutineRunPhase;
  runId: string;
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
  background: BackgroundTask[];
  blockEndsAt: number | null;
  nextBlock: NextBlock | null;
}

export type RunEnding = 'stopped' | 'ended' | 'complete';

export type RoutineRunSnapshot = SnapshotFrom<ReturnType<typeof createRoutineRunMachine>>;
