import type { DeviceCopy } from '@run-my-day/core/contract';
import type { DayAndTimeHistory, DayAndTimeVersion } from '@run-my-day/core/day-and-time';
import type { DayAndTimeApiInterface } from '@run-my-day/core/day-and-time-screen';
import type { Label, LabelledTask, LabelsAfterChange } from '@run-my-day/core/label';
import type { ListNumberRange } from '@run-my-day/core/list-query';
import type { Playlist } from '@run-my-day/core/playlist';
import type { RoutineRunStart, SavedEntries, SavedRoutine } from '@run-my-day/core/routine';
import type { RoutineEditorApiInterface } from '@run-my-day/core/routine-editor';
import type { RoutineApiInterface } from '@run-my-day/core/routine-screen';
import type {
  CopyReplacement,
  OutboxChange,
  OutboxEntry,
  StoredOutboxEntry,
} from '@run-my-day/core/sync';
import type {
  NextDateRequest,
  Task,
  TaskChangeRequest,
  UndoCompletionRequest,
} from '@run-my-day/core/task';
import type { RestoreProgressResult, TaskEditorApiInterface } from '@run-my-day/core/task-editor';
import type { MoveToNextDateResult } from '@run-my-day/core/task-menu';
import type { TaskApiInterface } from '@run-my-day/core/task-screen';
import type { TaskView } from '@run-my-day/core/task-view';
import type { PlayedTrack, TrackPlay } from '@run-my-day/core/track-play';
import type { SQL, SQLWrapper } from 'drizzle-orm';
import type { drizzle } from 'drizzle-orm/expo-sqlite';

import type { ClockClientInterface } from '../clock/clock.domain';
import type { DeviceTimeZoneInterface } from '../day-and-time/day-and-time.domain';
import type { IdClientInterface } from '../id/id.domain';
import type { LabelServerInterface } from '../label/label.domain';
import type { TrackPlayServerInterface } from '../music-library/track-play.domain';
import type { PlaylistServerInterface } from '../playlist/playlist.domain';
import type { RunLogServerInterface } from '../routine-run/run-log.domain';
import type { RunningDeviceServerInterface } from '../routine-run/running-device.domain';
import type { TaskViewServerInterface } from '../task-view/task-view.domain';
import type { DeviceRuns } from '@run-my-day/core/running-device';
import type { DeviceDataEvent, DeviceDataListener } from './device-data-event.domain';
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

export interface TaskQueryMoment {
  today: string;
  routineTaskIds: string[];
  labels: Label[];
}

export interface ServerCopy extends Omit<DeviceCopy, 'runningDevice'> {
  loadedAt: string;
}

export interface DeviceChange {
  entry: OutboxEntry;
  itemId: string;
}

export interface DeviceStoreInterface {
  hasLoaded(): boolean;
  hasLoadedTaskViews(): boolean;
  hasLoadedPlaylists(): boolean;
  hasLoadedLabels(): boolean;
  hasTasks(): boolean;
  readTasks(): Task[];
  readTask(id: string): Task | null;
  readSavedEntries(): SavedEntries;
  readTaskViews(): TaskView[];
  readPlaylists(): Playlist[];
  readPlayedTracks(): PlayedTrack[];
  readLabels(): Label[];
  readLabelledTasks(): LabelledTask[];
  readHistory(): DayAndTimeVersion[];
  saveTask(task: Task, change: DeviceChange): void;
  saveRoutine(routine: SavedRoutine, change: DeviceChange): void;
  saveRunStart(runStart: RoutineRunStart, change: DeviceChange): void;
  saveTaskView(taskView: TaskView, change: DeviceChange): void;
  deleteTaskView(change: DeviceChange): void;
  savePlaylist(playlist: Playlist, change: DeviceChange): void;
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

export interface DeviceUserInterface {
  read(): string | null;
  remember(userId: string): void;
}

export interface AppliedTaskChange<Result> {
  change: Extract<OutboxChange, { request: TaskChangeRequest }> | null;
  result: Result;
}

interface TaskServerInterface
  extends TaskApiInterface, Omit<TaskEditorApiInterface, 'undoCompletion'> {
  moveToNextDate(request: NextDateRequest, signal: AbortSignal): Promise<MoveToNextDateResult>;
  undoCompletion(
    request: UndoCompletionRequest,
    signal: AbortSignal
  ): Promise<RestoreProgressResult>;
}

export interface DeviceCopyApiInterface {
  readCopy(signal: AbortSignal): Promise<DeviceCopy>;
}

export interface DeviceServerApis {
  deviceCopyApi: DeviceCopyApiInterface;
  taskApi: TaskServerInterface;
  routineApi: RoutineApiInterface & RoutineEditorApiInterface;
  taskViewApi: TaskViewServerInterface;
  playlistApi: PlaylistServerInterface;
  trackPlayApi: TrackPlayServerInterface;
  labelApi: LabelServerInterface;
  dayAndTimeApi: DayAndTimeApiInterface;
  runLogApi: RunLogServerInterface;
  runningDeviceApi: RunningDeviceServerInterface;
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
