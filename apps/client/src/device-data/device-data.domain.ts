import type { Block } from '@run-my-day/core/block';
import type { DeviceCopy } from '@run-my-day/core/contract';
import type { DayAndTimeHistory, DayAndTimeVersion } from '@run-my-day/core/day-and-time';
import type { DayAndTimeApiInterface } from '@run-my-day/core/day-and-time-screen';
import type { Label, LabelledTask, LabelsAfterChange } from '@run-my-day/core/label';
import type { ListNumberRange } from '@run-my-day/core/list-query';
import type { Playlist } from '@run-my-day/core/playlist';
import type {
  MatchingView,
  RoutineRunStart,
  SavedEntries,
  SavedRoutine,
} from '@run-my-day/core/routine';
import type { LoggedRunEnd } from '@run-my-day/core/routine-run';
import type {
  CopyReplacement,
  DeviceMoment,
  OutboxChange,
  OutboxEntry,
  StoredOutboxEntry,
} from '@run-my-day/core/sync';
import type { MarkStepDoneRequest, Task, TaskChangeRequest } from '@run-my-day/core/task';
import type { TaskView } from '@run-my-day/core/task-view';
import type { PlayedTrack, TrackPlay } from '@run-my-day/core/track-play';
import type { SQL, SQLWrapper } from 'drizzle-orm';
import type { drizzle } from 'drizzle-orm/expo-sqlite';

import type { ClockClientInterface } from '../clock/clock.domain';
import type { DeviceTimeZoneInterface } from '../day-and-time/day-and-time.domain';
import type { IdClientInterface } from '../id/id.domain';
import type { DeviceRuns } from '@run-my-day/core/running-device';
import type { DeviceDataEvent, DeviceDataListener } from './device-data-event.domain';
import type { DeviceServerApis } from './device-server.domain';
import type { DeviceRunStoreInterface } from './device-run.domain';
import type { TaskReplacementResult } from './server-task.domain';

export type DeviceDatabase = ReturnType<typeof drizzle>;

export interface SignedInActor {
  send: (event: { type: 'opened' | 'closed' | 'pageHidden' }) => void;
}

export interface DeviceMomentSource {
  clock: ClockClientInterface;
  deviceTimeZone: DeviceTimeZoneInterface;
}

export interface TaskValuesMoment {
  versions: DayAndTimeVersion[];
  history: DayAndTimeHistory;
  now: string;
  today: string;
  settings: string;
}

export interface DeviceSpeechTexts extends Pick<TaskValuesMoment, 'settings' | 'today'> {
  database: DeviceDatabase;
  textsByTask: ReadonlyMap<string, string[]>;
}

export interface TaskReplacement {
  before: Task[];
  after: Task[];
}

export type SqlOperand = string | number | string[] | ListNumberRange;

export type ConditionTest = (value: SQLWrapper, operand: SqlOperand) => SQL;

export interface ServerCopy extends Omit<DeviceCopy, 'runningDevice'> {
  loadedAt: string;
}

export interface CopyArrival {
  copy: ServerCopy;
  refusedItemIds: string[];
  moment: TaskValuesMoment;
}

export interface DeviceChange {
  entry: OutboxEntry;
  itemId: string;
}

export interface DeviceStoreInterface {
  hasLoaded(): boolean;
  hasLoadedTaskViews(): boolean;
  hasLoadedPlaylists(): boolean;
  hasLoadedBlocks(): boolean;
  hasLoadedLabels(): boolean;
  hasTasks(): boolean;
  readTasks(): Task[];
  readTask(id: string): Task | null;
  readSavedEntries(): SavedEntries;
  readTaskViews(): TaskView[];
  readViewTasks<View extends MatchingView>(views: View[]): (View & { tasks: Task[] })[];
  readPlaylists(): Playlist[];
  readBlocks(): Block[];
  readPlayedTracks(): PlayedTrack[];
  readLabels(): Label[];
  readLabelledTasks(): LabelledTask[];
  readHistory(): DayAndTimeVersion[];
  saveTask(task: Task, change: DeviceChange): void;
  saveRoutine(routine: SavedRoutine, change: DeviceChange): void;
  saveRunStart(runStart: RoutineRunStart, change: DeviceChange): void;
  saveRunEnd(runEnd: LoggedRunEnd, change: DeviceChange): void;
  saveTaskView(taskView: TaskView, change: DeviceChange): void;
  deleteTaskView(change: DeviceChange): void;
  savePlaylist(playlist: Playlist, change: DeviceChange): void;
  saveBlock(block: Block, change: DeviceChange): void;
  savePlay(play: TrackPlay, change: DeviceChange): void;
  saveLabels(saved: LabelsAfterChange, change: DeviceChange): void;
  queueChange(change: DeviceChange): void;
  saveHistory(history: DayAndTimeVersion[]): void;
  replaceWithServerCopy(copy: ServerCopy): CopyReplacement;
  saveServerTask(task: Task, sentEntryId: string): TaskReplacementResult;
}

export interface DeviceOutboxInterface {
  readQueuedEntries(): OutboxEntry[];
  removeEntry(entry: OutboxEntry): void;
  refuseEntry(entry: OutboxEntry, rejection: string): void;
  readRefusals(itemId: string): string[];
  readRefusedEntries(): StoredOutboxEntry[];
  forgetDroppedUndos(itemId: string): void;
  startVersion(version: string): void;
}

export interface DeviceStores {
  database: DeviceDatabase;
  store: DeviceStoreInterface;
  outbox: DeviceOutboxInterface;
  runs: DeviceRunStoreInterface;
}

export interface DeviceDataInterface {
  readRememberedUser(): string | null;
  whenOpen(): Promise<DeviceStores>;
  openFor(userId: string): Promise<DeviceStores>;
  subscribe(listener: DeviceDataListener): () => void;
  notify(event: DeviceDataEvent, changedTaskId?: string): void;
}

export interface DeviceReadInput<Value> {
  read: (signal: AbortSignal, changedTaskId?: string) => Promise<Value>;
  changeEvents: DeviceDataEvent[];
  isShown?: boolean;
}

export interface DeviceUserInterface {
  read(): string | null;
  remember(userId: string): void;
}

export type TimedTaskChange = TaskChangeRequest & Pick<MarkStepDoneRequest, 'doneAt'>;

export type ApplyTaskChange<Result> = (
  before: Task,
  moment: DeviceMoment,
  store: DeviceStoreInterface
) => AppliedTaskChange<Result>;

interface AppliedTaskChange<Result> {
  change: Extract<OutboxChange, { request: TaskChangeRequest }> | null;
  result: Result;
}

export type ServerResult = { type: 'rejected'; rejection: string } | { type: string };

export interface DeviceLoaderInterface {
  whenPainted(): Promise<void>;
  whenSaved(): Promise<void>;
  whenOpen(): Promise<DeviceStores>;
  whenCopied(signal: AbortSignal): Promise<DeviceStores>;
  whenLoaded(signal: AbortSignal): Promise<DeviceStores>;
  refreshRuns(signal: AbortSignal): Promise<DeviceRuns>;
  queueChange(changedTaskId?: string): void;
  queueRuns(): void;
  noticeTakenRuns(): void;
}

export interface DeviceClientInput {
  deviceLoader: DeviceLoaderInterface;
  ids: IdClientInterface;
  clock: ClockClientInterface;
}

export interface DeviceDayAndTimeClientInput {
  deviceData: DeviceDataInterface;
  deviceLoader: DeviceLoaderInterface;
  serverApi: DayAndTimeApiInterface;
}

export interface DeviceTaskListInput extends DeviceMomentSource {
  deviceLoader: DeviceLoaderInterface;
}

export type RequestChange = Exclude<OutboxChange, { type: 'saveRunningDevice' }>;

export type ChangeSenders = {
  [Type in RequestChange['type']]: (
    request: Extract<RequestChange, { type: Type }>['request']
  ) => Promise<ServerResult>;
};

export interface SyncServerClientInput {
  deviceData: DeviceDataInterface;
  serverApis: DeviceServerApis;
  clock: ClockClientInterface;
}

export type DeviceTransaction = Parameters<Parameters<DeviceDatabase['transaction']>[0]>[0];
