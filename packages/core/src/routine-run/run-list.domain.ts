import type { ActorRefFrom, SnapshotFrom } from 'xstate';

import type { RoutineRunInput, RoutineRunSnapshot, RunCommand } from './routine-run.domain';
import type { createRoutineRunMachine } from './routine-run.machine';
import type { createRunListMachine } from './run-list.machine';
import type { DeviceRuns, RunningDevice } from '../running-device/running-device.domain';

export const emptyRunList = {
  runs: [],
  startingRun: null,
  elsewhere: null,
  movedFromTakenAt: 0,
  request: null,
  message: null,
};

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

export type RunActorStart = (input: RoutineRunInput) => ListedRun['actor'];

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

export interface RunElsewhere {
  routineName: string;
  isPaused: boolean;
  pausedRoutineNames: string[];
}

export interface RunListState {
  waitingRuns: WaitingRun[];
  runElsewhere: RunElsewhere | null;
  hasOtherRunningDevice: boolean;
  message: RunMessage | null;
}

interface RunStartRequest {
  type: 'runRequested' | 'runOpened';
  routineId: string;
  runId: string;
}

type RunRequest = RunStartRequest | { type: 'runHere' };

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
}

export type RunListEvent =
  | { type: 'opened' }
  | { type: 'closed' }
  | RunRequest
  | { type: 'runResumed'; runId: string }
  | { type: 'startConfirmed'; routineId: string; runId: string }
  | ({ type: 'runsRead' } & DeviceRuns)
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
