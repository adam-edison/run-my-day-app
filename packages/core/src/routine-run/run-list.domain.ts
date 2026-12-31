import type { ActorRefFrom, SnapshotFrom } from 'xstate';

import type { BackgroundTask } from './background-task.domain';
import type {
  RoutineRunInput,
  RoutineRunPhase,
  RoutineRunSnapshot,
  RoutineRunState,
  RunCommand,
  RunEnding,
} from './routine-run.domain';
import type { createRoutineRunMachine } from './routine-run.machine';
import type { createRunListMachine } from './run-list.machine';
import type { DeviceRuns, RunningDevice } from '../running-device/running-device.domain';
import type { RunSource } from './run-source.domain';

export const emptyRunList = {
  runs: [],
  startingRun: null,
  elsewhere: null,
  movedFromTakenAt: 0,
  request: null,
  message: null,
  background: [],
  lastPressedAt: null,
};

export const stepEndCommands = ['doneConfirmed', 'stepSkipped', 'taskSkipped'] as const;

export const shownRunCommands = [
  'retried',
  'doneConfirmed',
  'stepSkipped',
  'taskSkipped',
  'paused',
  'resumed',
  'extended',
  'stopConfirmed',
] as const;

export interface ListedRun {
  actor: ActorRefFrom<ReturnType<typeof createRoutineRunMachine>>;
  snapshot: RoutineRunSnapshot;
}

export interface ListedRunState {
  runId: string;
  isRestored: boolean;
  state: RoutineRunState;
}

export type RunActorStart = (input: RoutineRunInput) => ListedRun['actor'];

export type RunMessage =
  | {
      type: 'runEnded';
      name: string;
      outcome: RunEnding;
      waitingName: string;
    }
  | { type: 'nothingPlays'; sourceType: RunSource['type']; name: string }
  | { type: 'notFound' | 'loadFailed'; sourceType: RunSource['type'] };

export interface WaitingRun {
  runId: string;
  source: RunSource;
  name: string;
}

export interface GoingRun {
  runId: string;
  sourceId: string;
  phase: RoutineRunPhase;
}

export interface RunElsewhere {
  runId: string;
  name: string;
  isPaused: boolean;
}

export interface RunListState {
  waitingRuns: WaitingRun[];
  runsElsewhere: RunElsewhere[];
  hasOtherRunningDevice: boolean;
  message: RunMessage | null;
}

interface RunStartRequest {
  type: 'runRequested' | 'runOpened';
  source: RunSource;
  runId: string;
}

type RunRequest = RunStartRequest | { type: 'runHere'; runId: string };

interface RunListInput {
  deviceTimeZone: string;
}

export interface RunListContext extends RunListInput {
  runs: ListedRun[];
  startingRun: ListedRun | null;
  elsewhere: RunningDevice | null;
  movedFromTakenAt: number;
  request: RunRequest | null;
  message: RunMessage | null;
  background: BackgroundTask[];
  lastPressedAt: number | null;
}

export type RunListEvent =
  | { type: 'opened' }
  | { type: 'closed' }
  | RunRequest
  | { type: 'runResumed'; runId: string }
  | { type: 'startConfirmed'; source: RunSource; runId: string }
  | ({ type: 'runsRead' } & DeviceRuns)
  | { type: 'tasksLeft'; tasks: BackgroundTask[] }
  | { type: 'backgroundTimeUp' }
  | { type: 'backgroundExtended'; id: string; addedSeconds: number }
  | { type: 'messageClosed' }
  | { type: `xstate.snapshot.${string}`; snapshot: RoutineRunSnapshot }
  | RunCommand;

export interface RunListMachineTypes {
  context: RunListContext;
  events: RunListEvent;
  input: RunListInput;
}

export interface RunListPieceInput {
  context: RunListContext;
  event: RunListEvent;
}

export type RunListSnapshot = SnapshotFrom<ReturnType<typeof createRunListMachine>>;

export type RunListActor = ActorRefFrom<ReturnType<typeof createRunListMachine>>;
