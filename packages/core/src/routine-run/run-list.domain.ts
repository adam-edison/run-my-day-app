import type { ActorRefFrom, SnapshotFrom } from 'xstate';

import type { BlockScreenLists } from '../block-screen/block-screen.domain';
import type { BackgroundStop, BackgroundTask } from './background-task.domain';
import type { DayOutlook } from './day-outlook.domain';
import type { EventMemory } from './event-memory.domain';
import { emptyEventMemory } from './event-memory.helpers';
import type {
  RoutineRunApis,
  RoutineRunInput,
  RoutineRunPhase,
  RoutineRunSnapshot,
  RoutineRunState,
  RunEnding,
} from './routine-run.domain';
import type { RunCommand } from './routine-run-event.domain';
import type { createRoutineRunMachine } from './routine-run.machine';
import type { createRunListMachine } from './run-list.machine';
import type { NextBlock } from './run-block.domain';
import type { DeviceRuns, RunningDevice } from '../running-device/running-device.domain';
import type { RunSource } from './run-source.domain';
import type { SleepNow } from './sleep-following.domain';
import type { StoppedStep } from './run-view-stop.domain';

export const emptyRunList = {
  runs: [],
  startingRun: null,
  elsewhere: null,
  blocksElsewhere: { waiting: [], endedRunIds: [] },
  movedFromTakenAt: 0,
  request: null,
  message: null,
  background: [],
  lastPressedAt: null,
  blockLists: null,
  itemsToRead: [],
  eventMemory: emptyEventMemory,
  restoredBlockRunIds: [],
  nextBlock: null,
  dayOutlook: null,
  blockMessages: [],
  sleep: { times: [], phase: 'unknown' as const, onSince: 0, endsAt: 0, over: [] },
  runIdsToPause: [],
  openedAt: 0,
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
  backgroundEndTimes: number[];
  isEndedInPause: boolean;
  runId: string;
  isContinued: boolean;
  state: RoutineRunState;
}

export type RunActorStart = (input: RoutineRunInput) => ListedRun['actor'];

export type BlockMessage =
  | { type: 'overbooked'; runId: string; name: string; overMinutes: number }
  | { type: 'unmatched'; eventId: string; title: string }
  | { type: 'overlapping'; eventId: string; title: string };

export type RunMessage =
  | BlockMessage
  | ({ type: 'stepStopped' } & StoppedStep)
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

export interface BlocksElsewhere {
  waiting: RunElsewhere[];
  endedRunIds: string[];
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

export type ItemsToRead = 'all' | string[];

export type ListsReadApis = Pick<RoutineRunApis, 'blockApis' | 'taskApi'>;

export interface ItemsReadInput {
  itemsToRead: ItemsToRead;
  lists: BlockScreenLists | null;
}

export interface RunListContext extends RunListInput {
  runs: ListedRun[];
  startingRun: ListedRun | null;
  elsewhere: RunningDevice | null;
  blocksElsewhere: BlocksElsewhere;
  movedFromTakenAt: number;
  request: RunRequest | null;
  message: RunMessage | null;
  background: BackgroundTask[];
  lastPressedAt: number | null;
  blockLists: BlockScreenLists | null;
  itemsToRead: ItemsToRead;
  eventMemory: EventMemory;
  restoredBlockRunIds: string[];
  nextBlock: NextBlock | null;
  dayOutlook: DayOutlook | null;
  blockMessages: BlockMessage[];
  sleep: SleepNow;
  runIdsToPause: string[];
  openedAt: number;
}

export type RunListEvent =
  | { type: 'opened' }
  | { type: 'closed' }
  | { type: 'pageHidden' }
  | RunRequest
  | { type: 'runResumed'; runId: string }
  | { type: 'startConfirmed'; source: RunSource; runId: string }
  | ({ type: 'runsRead' } & DeviceRuns)
  | { type: 'itemsChanged'; changedTaskId?: string }
  | { type: 'itemsRead'; lists: BlockScreenLists }
  | { type: 'calendarDue' }
  | { type: 'blocksConfirmed' }
  | { type: 'tasksLeft'; tasks: BackgroundTask[] }
  | { type: 'backgroundTimeUp' }
  | { type: 'backgroundExtended'; id: string; addedSeconds: number }
  | BackgroundStop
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
