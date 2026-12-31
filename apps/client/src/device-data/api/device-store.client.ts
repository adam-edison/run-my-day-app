import type { DayAndTimeVersion } from '@run-my-day/core/day-and-time';
import type { Label, LabelledTask, LabelsAfterChange } from '@run-my-day/core/label';
import type { Playlist } from '@run-my-day/core/playlist';
import type { RoutineRunStart, SavedEntries, SavedRoutine } from '@run-my-day/core/routine';
import { type CopyReplacement, findRefusedItemIds, toKeptCopy } from '@run-my-day/core/sync';
import type { Task } from '@run-my-day/core/task';
import type { PlayedTrack, TrackPlay } from '@run-my-day/core/track-play';
import type { TaskView } from '@run-my-day/core/task-view';
import { eq } from 'drizzle-orm';

import type {
  DeviceChange,
  DeviceDatabase,
  DeviceMomentSource,
  DeviceStoreInterface,
  ServerCopy,
  TaskReplacementResult,
} from '../device-data.domain';
import { deviceTask, deviceTaskView } from '../device-data.schema';
import { readDeviceCopy, replaceDeviceCopy, toDeviceCopy } from '../device-copy-rows.helpers';
import { readLabelledTasks, readLabels, saveLabelRows } from '../device-label-rows.helpers';
import { addPlayRow, readPlayedTracks } from '../device-played-track-rows.helpers';
import {
  replaceTaskRow,
  savePlaylistRow,
  saveRoutineRow,
  saveRunStartRow,
  saveTaskRow,
  saveTaskViewRow,
} from '../device-saved-rows.helpers';
import {
  readHistory,
  readPlaylistRows,
  readRoutineRows,
  readTaskRows,
  readTaskViewRows,
  toCurrentDeviceTask,
  toTaskFields,
  writeHistory,
  writeLoad,
} from '../device-store-rows.helpers';
import {
  toTaskValuesMoment,
  replaceTaskValues,
  writeTaskValues,
} from '../device-task-values.helpers';
import { DeviceLoadsClient } from './device-loads.client';
import { isChangedAgain, hasChanges, queueChange, readStoredEntries } from './device-outbox.client';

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
    const versions = this.readHistory();
    const now = this.momentSource.clock.now().toISOString();
    const tasks = this.readTasks().map(task => toCurrentDeviceTask(task, { versions, now }));
    const routineRows = readRoutineRows(this.database);
    const taskPairs = tasks.map(task => [task.id, task] as const);
    const routinePairs = routineRows.map(row => [row.id, row.routine] as const);
    return { tasksById: new Map(taskPairs), routinesById: new Map(routinePairs) };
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
    this.database.transaction(transaction => {
      saveRoutineRow(transaction, routine);
      queueChange(transaction, change);
    });
  }

  saveRunStart(runStart: RoutineRunStart, change: DeviceChange): void {
    this.database.transaction(transaction => {
      saveRunStartRow(transaction, runStart);
      queueChange(transaction, change);
    });
  }

  saveTaskView(taskView: TaskView, change: DeviceChange): void {
    this.database.transaction(transaction => {
      saveTaskViewRow(transaction, taskView);
      queueChange(transaction, change);
    });
  }

  deleteTaskView(change: DeviceChange): void {
    this.database.transaction(transaction => {
      const matchesTaskView = eq(deviceTaskView.id, change.itemId);
      transaction.delete(deviceTaskView).where(matchesTaskView).run();
      queueChange(transaction, change);
    });
  }

  savePlaylist(playlist: Playlist, change: DeviceChange): void {
    this.database.transaction(transaction => {
      savePlaylistRow(transaction, playlist);
      queueChange(transaction, change);
    });
  }

  savePlay(play: TrackPlay, change: DeviceChange): void {
    this.database.transaction(transaction => {
      addPlayRow(transaction, play);
      queueChange(transaction, change);
    });
  }

  saveLabels(saved: LabelsAfterChange, change: DeviceChange): void {
    const history = this.readHistory();
    const moment = toTaskValuesMoment(history, this.momentSource);
    this.database.transaction(transaction => {
      saveLabelRows(transaction, saved, moment);
      queueChange(transaction, change);
    });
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
      return isChangedAgain(entries, { sentEntryId, itemId: task.id })
        ? 'keptForQueuedChanges'
        : replaceTaskRow(transaction, task, moment);
    });
  }

  replaceWithServerCopy(copy: ServerCopy): CopyReplacement {
    this.loads.forget();
    return this.database.transaction(transaction => {
      const entries = readStoredEntries(transaction);

      if (hasChanges(entries)) {
        return 'keptForQueuedChanges';
      }

      const refusedItemIds = findRefusedItemIds(entries);
      const server = toDeviceCopy(copy);
      const device = readDeviceCopy(transaction);
      const kept = toKeptCopy(server, device, refusedItemIds);
      replaceDeviceCopy(transaction, device, kept);
      writeHistory(transaction, copy.history);
      const moment = toTaskValuesMoment(copy.history, this.momentSource);
      const replacement = { before: device.tasks, after: kept.tasks };
      replaceTaskValues(transaction, replacement, moment);
      writeLoad(transaction, copy.loadedAt);
      return 'replaced';
    });
  }
}
