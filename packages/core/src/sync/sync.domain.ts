import type { SaveAnnouncementSettingsRequest } from '../announcement/announcement-settings.domain';
import type { SaveDefaultSoundRequest } from '../announcement/default-sound.domain';
import type { BlockIdRequest, CreateBlockRequest, UpdateBlockRequest } from '../block/block.domain';
import type { EntryListChanges, Identified } from '../change/item-changes.domain';
import type {
  CreateLabelRequest,
  DeleteLabelRequest,
  MoveLabelRequest,
  UpdateLabelRequest,
} from '../label/label.domain';
import type {
  CreateOwnSoundRequest,
  DeleteOwnSoundRequest,
  RenameOwnSoundRequest,
} from '../own-sound/own-sound.domain';
import type {
  CreatePlaylistRequest,
  PlaylistIdRequest,
  UpdatePlaylistRequest,
} from '../playlist/playlist.domain';
import type {
  CreateRoutineRequest,
  RoutineIdRequest,
  UpdateRoutineRequest,
} from '../routine/routine.domain';
import type {
  CreateTaskViewRequest,
  DeleteTaskViewRequest,
  ManualOrderRequest,
  RenameTaskViewRequest,
  UpdateTaskViewRequest,
} from '../task-view/task-view.domain';
import type { LoggedRunEnd, LoggedRunStart } from '../routine-run/run-record.domain';
import type { DeviceRuns, RunningDevice } from '../running-device/running-device.domain';
import type {
  CompleteTaskRequest,
  InterruptStepRequest,
  SetStepReadyRequest,
} from '../task/task-change.domain';
import type { TrackPlay } from '../track-play/track-play.domain';
import type { CreateTaskRequest } from '../task/task-create.domain';
import type {
  MarkStepDoneRequest,
  NextDateRequest,
  RestoreProgressRequest,
  UndoCompletionRequest,
  UpdateTaskRequest,
} from '../task/task-request.domain';

export type OutboxChange =
  | { type: 'createTask'; request: CreateTaskRequest }
  | { type: 'updateTask'; request: UpdateTaskRequest }
  | { type: 'markStepDone'; request: MarkStepDoneRequest }
  | { type: 'setStepReady'; request: SetStepReadyRequest }
  | { type: 'interruptStep'; request: InterruptStepRequest }
  | { type: 'completeTask'; request: CompleteTaskRequest }
  | { type: 'restoreProgress'; request: RestoreProgressRequest }
  | { type: 'moveToNextDate'; request: NextDateRequest }
  | { type: 'undoCompletion'; request: UndoCompletionRequest }
  | { type: 'createRoutine'; request: CreateRoutineRequest }
  | { type: 'updateRoutine'; request: UpdateRoutineRequest }
  | { type: 'archiveRoutine'; request: RoutineIdRequest }
  | { type: 'restoreRoutine'; request: RoutineIdRequest }
  | { type: 'createTaskView'; request: CreateTaskViewRequest }
  | { type: 'updateTaskView'; request: UpdateTaskViewRequest }
  | { type: 'renameTaskView'; request: RenameTaskViewRequest }
  | { type: 'saveManualOrder'; request: ManualOrderRequest }
  | { type: 'addToManualOrder'; request: ManualOrderRequest }
  | { type: 'deleteTaskView'; request: DeleteTaskViewRequest }
  | { type: 'createPlaylist'; request: CreatePlaylistRequest }
  | { type: 'updatePlaylist'; request: UpdatePlaylistRequest }
  | { type: 'archivePlaylist'; request: PlaylistIdRequest }
  | { type: 'restorePlaylist'; request: PlaylistIdRequest }
  | { type: 'createBlock'; request: CreateBlockRequest }
  | { type: 'updateBlock'; request: UpdateBlockRequest }
  | { type: 'archiveBlock'; request: BlockIdRequest }
  | { type: 'restoreBlock'; request: BlockIdRequest }
  | { type: 'createLabel'; request: CreateLabelRequest }
  | { type: 'updateLabel'; request: UpdateLabelRequest }
  | { type: 'moveLabel'; request: MoveLabelRequest }
  | { type: 'deleteLabel'; request: DeleteLabelRequest }
  | { type: 'createOwnSound'; request: CreateOwnSoundRequest }
  | { type: 'renameOwnSound'; request: RenameOwnSoundRequest }
  | { type: 'deleteOwnSound'; request: DeleteOwnSoundRequest }
  | { type: 'recordRunStart'; request: LoggedRunStart }
  | { type: 'recordRunEnd'; request: LoggedRunEnd }
  | { type: 'recordPlay'; request: TrackPlay }
  | { type: 'saveAnnouncementSettings'; request: SaveAnnouncementSettingsRequest }
  | { type: 'saveDefaultSound'; request: SaveDefaultSoundRequest }
  | { type: 'saveRunningDevice'; request: Pick<RunningDevice, 'deviceId'> };

export type TaskSave = Extract<OutboxChange, { type: 'updateTask' }>;

export type ListSave = Extract<
  OutboxChange,
  { type: 'updateRoutine' | 'updatePlaylist' | 'updateBlock' }
>;

export interface EntryListSave<Entry extends Identified> {
  id: string;
  name?: string;
  entryChanges?: EntryListChanges<Entry>;
}

export interface OutboxEntry {
  id: string;
  change: OutboxChange;
}

export interface StoredOutboxEntry extends OutboxEntry {
  refusal: string | null;
}

export interface Acceptance {
  removedIds: string[];
  shortened: OutboxEntry[];
  requeuedIds: string[];
}

export type SendResult =
  | { type: 'sent' }
  | { type: 'copyCurrent' }
  | { type: 'refused'; rejection: string }
  | { type: 'sessionRejected' };

export type SendOutcome =
  'sent' | 'copyCurrent' | 'runsSent' | 'refused' | 'sessionRejected' | 'empty';

export type CopyReplacement = 'replaced' | 'keptForQueuedChanges';

export interface OutboxInterface {
  readQueuedEntries(): Promise<OutboxEntry[]>;
  removeEntry(entry: OutboxEntry): Promise<void>;
  refuseEntry(entry: OutboxEntry, rejection: string): Promise<void>;
}

export interface SyncServerInterface {
  sendEntry(entry: OutboxEntry, signal: AbortSignal): Promise<SendResult>;
  refreshRuns(signal: AbortSignal): Promise<DeviceRuns>;
  refresh(signal: AbortSignal): Promise<CopyReplacement>;
}

export interface SyncApis {
  outbox: OutboxInterface;
  syncServer: SyncServerInterface;
}

export interface SyncContext {
  retryCount: number;
  isOffline: boolean;
  hasQueuedChange: boolean;
  hasChangeNotice: boolean;
  isCopyOutdated: boolean;
  areRunsOutdated: boolean;
  reads: SyncReads;
}

export type SyncEvent =
  | { type: 'changeQueued' }
  | { type: 'changeNoticed' }
  | { type: 'runsNoticed' }
  | { type: 'refreshRequested' }
  | { type: 'wentOnline' }
  | { type: 'wentOffline' };

export interface SyncMachineTypes {
  context: SyncContext;
  events: SyncEvent;
}

export interface SyncPieceInput {
  context: SyncContext;
  event: SyncEvent;
}

export type SyncPhase = 'sending' | 'refreshing' | 'waiting' | 'signedOut' | 'idle';

export interface SyncState {
  phase: SyncPhase;
  isOffline: boolean;
}

export interface SyncReads {
  copy: boolean;
  runs: boolean;
}

export const initialSyncContext: SyncContext = {
  retryCount: 0,
  isOffline: false,
  hasQueuedChange: false,
  hasChangeNotice: false,
  isCopyOutdated: true,
  areRunsOutdated: false,
  reads: { copy: false, runs: false },
};
