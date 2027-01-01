import type { Block } from '@run-my-day/core/block';
import type { DayAndTimeVersion } from '@run-my-day/core/day-and-time';
import type { Label, LabelledTask, LabelsAfterChange } from '@run-my-day/core/label';
import type { Playlist } from '@run-my-day/core/playlist';
import type {
  MatchingView,
  RoutineRunStart,
  SavedEntries,
  SavedRoutine,
} from '@run-my-day/core/routine';
import { type CopyReplacement, findRefusedItemIds, hasWaitingChange } from '@run-my-day/core/sync';
import type { LoggedRunEnd } from '@run-my-day/core/routine-run';
import type { Task } from '@run-my-day/core/task';
import type { PlayedTrack, TrackPlay } from '@run-my-day/core/track-play';
import type { TaskView } from '@run-my-day/core/task-view';
import { eq } from 'drizzle-orm';

import type {
  DeviceChange,
  DeviceDatabase,
  DeviceMomentSource,
  DeviceStoreInterface,
  DeviceTransaction,
  ServerCopy,
} from '../device-data.domain';
import type { TaskReplacementResult } from '../server-task.domain';
import { deviceTask } from '../device-data.schema';
import { readBlockRows, takeViewFromBlocks } from '../device-block-rows.helpers';
import { replaceDeviceCopy } from '../device-copy-rows.helpers';
import { addEndedTaskRuns } from '../device-last-task-run-rows.helpers';
import { readSavedEntries, readViewTasks } from '../device-view-source.helpers';
import { readLabelledTasks, readLabels, saveLabelRows } from '../device-label-rows.helpers';
import { addPlayRow, readPlayedTracks } from '../device-played-track-rows.helpers';
import {
  deleteTaskViewRow,
  replaceTaskRow,
  saveBlockRow,
  savePlaylistRow,
  saveRoutineRow,
  saveRunStartRow,
  saveTaskRow,
  saveTaskViewRow,
} from '../device-saved-rows.helpers';
import {
  readHistory,
  readPlaylistRows,
  readTaskRows,
  readTaskViewRows,
  toTaskFields,
  writeHistory,
} from '../device-store-rows.helpers';
import { toTaskValuesMoment, writeTaskValues } from '../device-task-values.helpers';
import { DeviceLoadsClient } from './device-loads.client';
import { queueChange, readStoredEntries } from './device-outbox.client';

export class DeviceStoreClient implements DeviceStoreInterface {
  private readonly database: DeviceDatabase;
  private readonly momentSource: DeviceMomentSource;
  private readonly loads: DeviceLoadsClient;

  constructor(database: DeviceDatabase, momentSource: DeviceMomentSource) {
    this.database = database;
    this.momentSource = momentSource;
    this.loads = new DeviceLoadsClient(database);
  }

  hasLoaded(): boolean {
    return this.loads.readLoad() !== undefined;
  }

  hasLoadedTaskViews(): boolean {
    return this.loads.readLoad()?.hasTaskViews === true;
  }

  hasLoadedPlaylists(): boolean {
    return this.loads.readLoad()?.hasPlaylists === true;
  }

  hasLoadedLabels(): boolean {
    return this.loads.readLoad()?.hasLabels === true;
  }

  hasLoadedBlocks(): boolean {
    return this.loads.readLoad()?.hasBlocks === true;
  }

  hasTasks(): boolean {
    return this.loads.hasTasks();
  }

  readTasks(): Task[] {
    return readTaskRows(this.database).map(row => toTaskFields(row.task));
  }

  readTask(id: string): Task | null {
    const matchesTask = eq(deviceTask.id, id);
    const row = this.database.select().from(deviceTask).where(matchesTask).get();
    return row === undefined ? null : toTaskFields(row.task);
  }

  readSavedEntries(): SavedEntries {
    return readSavedEntries(this.database, this.momentSource);
  }

  readViewTasks<View extends MatchingView>(views: View[]): (View & { tasks: Task[] })[] {
    return readViewTasks(this.database, this.momentSource, views);
  }

  readTaskViews(): TaskView[] {
    return readTaskViewRows(this.database).map(row => row.taskView);
  }

  readPlaylists(): Playlist[] {
    return readPlaylistRows(this.database).map(row => row.playlist);
  }

  readPlayedTracks(): PlayedTrack[] {
    return readPlayedTracks(this.database);
  }

  readBlocks(): Block[] {
    return readBlockRows(this.database).map(row => row.block);
  }

  readLabels(): Label[] {
    return readLabels(this.database);
  }

  readLabelledTasks(): LabelledTask[] {
    return readLabelledTasks(this.database);
  }

  readHistory(): DayAndTimeVersion[] {
    return readHistory(this.database);
  }

  saveTask(task: Task, change: DeviceChange): void {
    const history = this.readHistory();
    const moment = toTaskValuesMoment(history, this.momentSource);
    this.database.transaction(transaction => {
      writeTaskValues(transaction, task, moment);
      saveTaskRow(transaction, task);
      queueChange(transaction, change);
    });
  }

  saveRoutine(routine: SavedRoutine, change: DeviceChange): void {
    this.saveWithChange(change, transaction => saveRoutineRow(transaction, routine));
  }

  saveRunStart(runStart: RoutineRunStart, change: DeviceChange): void {
    this.saveWithChange(change, transaction => saveRunStartRow(transaction, runStart));
  }

  saveRunEnd(runEnd: LoggedRunEnd, change: DeviceChange): void {
    this.saveWithChange(change, transaction => addEndedTaskRuns(transaction, runEnd));
  }

  saveTaskView(taskView: TaskView, change: DeviceChange): void {
    this.saveWithChange(change, transaction => saveTaskViewRow(transaction, taskView));
  }

  deleteTaskView(change: DeviceChange): void {
    this.database.transaction(transaction => {
      deleteTaskViewRow(transaction, change.itemId);
      takeViewFromBlocks(transaction, change.itemId);
      queueChange(transaction, change);
    });
  }

  savePlaylist(playlist: Playlist, change: DeviceChange): void {
    this.saveWithChange(change, transaction => savePlaylistRow(transaction, playlist));
  }

  savePlay(play: TrackPlay, change: DeviceChange): void {
    this.saveWithChange(change, transaction => addPlayRow(transaction, play));
  }

  saveLabels(saved: LabelsAfterChange, change: DeviceChange): void {
    const history = this.readHistory();
    const moment = toTaskValuesMoment(history, this.momentSource);
    this.database.transaction(transaction => {
      saveLabelRows(transaction, saved, moment);
      queueChange(transaction, change);
    });
  }

  saveBlock(block: Block, change: DeviceChange): void {
    this.saveWithChange(change, transaction => saveBlockRow(transaction, block));
  }

  queueChange(change: DeviceChange): void {
    this.database.transaction(transaction => queueChange(transaction, change));
  }

  saveHistory(history: DayAndTimeVersion[]): void {
    this.database.transaction(transaction => writeHistory(transaction, history));
  }

  saveServerTask(task: Task, sentEntryId: string): TaskReplacementResult {
    const history = this.readHistory();
    const moment = toTaskValuesMoment(history, this.momentSource);
    return this.database.transaction(transaction => {
      const entries = readStoredEntries(transaction);
      return replaceTaskRow(transaction, { task, sentEntryId, entries }, moment);
    });
  }

  replaceWithServerCopy(copy: ServerCopy): CopyReplacement {
    this.loads.forget();
    return this.database.transaction(transaction => {
      const entries = readStoredEntries(transaction);

      if (hasWaitingChange(entries)) {
        return 'keptForQueuedChanges';
      }

      const refusedItemIds = findRefusedItemIds(entries);
      const moment = toTaskValuesMoment(copy.history, this.momentSource);
      replaceDeviceCopy(transaction, { copy, refusedItemIds, moment });
      return 'replaced';
    });
  }

  private saveWithChange(
    change: DeviceChange,
    save: (transaction: DeviceTransaction) => void
  ): void {
    this.database.transaction(transaction => {
      save(transaction);
      queueChange(transaction, change);
    });
  }
}
