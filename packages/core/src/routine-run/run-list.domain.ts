import type { ActorRefFrom, SnapshotFrom } from 'xstate';

import type { BlockScreenLists } from '../block-screen/block-screen.domain';
import type { BackgroundTask } from './background-task.domain';
import type { EventMemory } from './event-memory.domain';
import type {
  RoutineRunPhase,
  RoutineRunSnapshot,
  RunEnding,
  SavedRun,
} from './routine-run.domain';
import type { RunCommand } from './routine-run-event.domain';
import type { createRoutineRunMachine } from './routine-run.machine';
import type { createRunListMachine } from './run-list.machine';
import type { NextBlock } from './run-block.domain';
import type { RunSource } from './run-source.domain';

export interface ListedRun {
  actor: ActorRefFrom<ReturnType<typeof createRoutineRunMachine>>;
  snapshot: RoutineRunSnapshot;
}

export type RunMessage =
  | {
      type: 'runEnded';
      name: string;
      outcome: RunEnding;
      waitingName: string;
    }
  | { type: 'nothingPlays'; sourceType: RunSource['type']; name: string }
  | { type: 'notFound' | 'loadFailed'; sourceType: RunSource['type'] }
  | { type: 'overbooked'; name: string; overMinutes: number }
  | { type: 'unmatched'; title: string };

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

export interface RunListState {
  waitingRuns: WaitingRun[];
  message: RunMessage | null;
}

interface RunRequest {
  type: 'runRequested' | 'runOpened';
  source: RunSource;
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
  background: BackgroundTask[];
  blockLists: BlockScreenLists | null;
  eventMemory: EventMemory;
  nextBlock: NextBlock | null;
  blockMessages: RunMessage[];
}

export type RunListEvent =
  | { type: 'opened' }
  | { type: 'closed' }
  | RunRequest
  | { type: 'runResumed'; runId: string }
  | {
      type: 'runsRead';
      runs: SavedRun[];
      background: BackgroundTask[];
      eventMemory: EventMemory;
    }
  | { type: 'itemsChanged' }
  | { type: 'itemsRead'; lists: BlockScreenLists }
  | { type: 'calendarDue' }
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
