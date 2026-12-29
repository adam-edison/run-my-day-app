import type { ActorRefFrom, SnapshotFrom } from 'xstate';

import type {
  RoutineRunSnapshot,
  RoutineRunState,
  RunCommand,
  SavedRun,
} from './routine-run.domain';
import type { createRoutineRunMachine } from './routine-run.machine';
import type { createRunListMachine } from './run-list.machine';

export interface ListedRun {
  actor: ActorRefFrom<ReturnType<typeof createRoutineRunMachine>>;
  snapshot: RoutineRunSnapshot;
}

export interface ListedRunState {
  runId: string;
  state: RoutineRunState;
}

export type RunMessage =
  | {
      type: 'runEnded';
      routineName: string;
      outcome: 'complete' | 'stopped';
      waitingName: string;
    }
  | { type: 'nothingPlays'; routineName: string }
  | { type: 'notFound' }
  | { type: 'loadFailed' };

export interface WaitingRun {
  runId: string;
  routineId: string;
  routineName: string;
}

export interface RunListState {
  waitingRuns: WaitingRun[];
  message: RunMessage | null;
}

interface RunRequest {
  type: 'runRequested' | 'runOpened';
  routineId: string;
  runId: string;
}

interface RunListInput {
  deviceTimeZone: string;
}

export interface RunListContext extends RunListInput {
  runs: ListedRun[];
  startingRun: ListedRun | null;
  request: RunRequest | null;
  message: RunMessage | null;
}

export type RunListEvent =
  | { type: 'opened' }
  | { type: 'closed' }
  | RunRequest
  | { type: 'runResumed'; runId: string }
  | { type: 'runsRead'; runs: SavedRun[] }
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
