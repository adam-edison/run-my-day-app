import type { DayAndTimeVersion } from '@run-my-day/core/day-and-time';
import type { Label, LabelledTask, LabelsAfterChange } from '@run-my-day/core/label';
import type { Playlist } from '@run-my-day/core/playlist';
import {
  type MatchingView,
  type RoutineRunStart,
  type SavedEntries,
  type SavedRoutine,
  toRoutineViews,
  toSavedEntries,
} from '@run-my-day/core/routine';
import { findRefusedItemIds, toSendableEntries, toKeptCopy } from '@run-my-day/core/sync';
import type { Task } from '@run-my-day/core/task';
import type { PlayedTrack, TrackPlay } from '@run-my-day/core/track-play';
import type { TaskView } from '@run-my-day/core/task-view';
import { eq } from 'drizzle-orm';

import type {
  CopyReplacement,
  DeviceChange,
  DeviceDatabase,
  DeviceMomentSource,
  DeviceStoreInterface,
  ServerCopy,
} from '../device-data.domain';
import { deviceTask } from '../device-data.schema';
import { readDeviceCopy, toDeviceCopy, writeDeviceCopy } from '../device-copy-rows.helpers';
import { readViewTaskSource } from '../device-view-source.helpers';
import { readLabelledTasks, readLabels, saveLabelRows } from '../device-label-rows.helpers';
import { addPlayRow, readPlayedTracks } from '../device-played-track-rows.helpers';
import {
  deleteTaskViewRow,
  savePlaylistRow,
  saveRoutineRow,
  saveRunStartRow,
  saveTaskRow,
  saveTaskViewRow,
} from '../device-saved-rows.helpers';
import {
  readHistory,
  readLoads,
  readPlaylistRows,
  readTaskRows,
  readTaskViewRows,
  toTaskFields,
  writeHistory,
  writeLoad,
} from '../device-store-rows.helpers';
import {
  toTaskValuesMoment,
  replaceTaskValues,
  writeTaskValues,
} from '../device-task-values.helpers';
import { queueDeviceChange, readStoredEntries } from './device-outbox.client';

export class DeviceStoreClient implements DeviceStoreInterface {
  private readonly database: DeviceDatabase;
  private readonly momentSource: DeviceMomentSource;

  constructor(database: DeviceDatabase, momentSource: DeviceMomentSource) {
    this.database = database;
    this.momentSource = momentSource;
  }

  hasLoaded(): boolean {
    return readLoads(this.database).length > 0;
  }

  hasLoadedTaskViews(): boolean {
    return readLoads(this.database).some(load => load.hasTaskViews);
  }

  hasLoadedPlaylists(): boolean {
    return readLoads(this.database).some(load => load.hasPlaylists);
  }

  hasLoadedLabels(): boolean {
    return readLoads(this.database).some(load => load.hasLabels);
  }

  hasTasks(): boolean {
    const row = this.database.select({ id: deviceTask.id }).from(deviceTask).limit(1).get();
    return row !== undefined;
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
    const source = readViewTaskSource(this.database, this.momentSource);
    return toSavedEntries({ ...source, views: toRoutineViews(source.views, source) });
  }

  readViewTasks<View extends MatchingView>(views: View[]): (View & { tasks: Task[] })[] {
    const source = readViewTaskSource(this.database, this.momentSource);
    return toRoutineViews(views, source);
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
      queueDeviceChange(transaction, change);
    });
  }

  saveRoutine(routine: SavedRoutine, change: DeviceChange): void {
    this.database.transaction(transaction => {
      saveRoutineRow(transaction, routine);
      queueDeviceChange(transaction, change);
    });
  }

  saveRunStart(runStart: RoutineRunStart, change: DeviceChange): void {
    this.database.transaction(transaction => {
      saveRunStartRow(transaction, runStart);
      queueDeviceChange(transaction, change);
    });
  }

  saveTaskView(taskView: TaskView, change: DeviceChange): void {
    this.database.transaction(transaction => {
      saveTaskViewRow(transaction, taskView);
      queueDeviceChange(transaction, change);
    });
  }

  deleteTaskView(change: DeviceChange): void {
    this.database.transaction(transaction => {
      deleteTaskViewRow(transaction, change.itemId);
      queueDeviceChange(transaction, change);
    });
  }

  savePlaylist(playlist: Playlist, change: DeviceChange): void {
    this.database.transaction(transaction => {
      savePlaylistRow(transaction, playlist);
      queueDeviceChange(transaction, change);
    });
  }

  savePlay(play: TrackPlay, change: DeviceChange): void {
    this.database.transaction(transaction => {
      addPlayRow(transaction, play);
      queueDeviceChange(transaction, change);
    });
  }

  saveLabels(saved: LabelsAfterChange, change: DeviceChange): void {
    const history = this.readHistory();
    const moment = toTaskValuesMoment(history, this.momentSource);
    this.database.transaction(transaction => {
      saveLabelRows(transaction, saved, moment);
      queueDeviceChange(transaction, change);
    });
  }

  queueChange(change: DeviceChange): void {
    this.database.transaction(transaction => queueDeviceChange(transaction, change));
  }

  saveHistory(history: DayAndTimeVersion[]): void {
    this.database.transaction(transaction => writeHistory(transaction, history));
  }

  replaceWithServerCopy(copy: ServerCopy): CopyReplacement {
    return this.database.transaction(transaction => {
      const entries = readStoredEntries(transaction);
      const queuedEntries = toSendableEntries(entries).filter(
        ({ change }) => change.type !== 'saveRunningDevice'
      );

      if (queuedEntries.length > 0) {
        return 'keptForQueuedChanges';
      }

      const refusedItemIds = findRefusedItemIds(entries);
      const server = toDeviceCopy(copy);
      const device = readDeviceCopy(transaction);
      const kept = toKeptCopy(server, device, refusedItemIds);
      writeDeviceCopy(transaction, kept);
      writeHistory(transaction, copy.history);
      const moment = toTaskValuesMoment(copy.history, this.momentSource);
      const replacement = { before: device.tasks, after: kept.tasks };
      replaceTaskValues(transaction, replacement, moment);
      writeLoad(transaction, copy.loadedAt);
      return 'replaced';
    });
  }
}
