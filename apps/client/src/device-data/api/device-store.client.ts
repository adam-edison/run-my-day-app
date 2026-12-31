import type { Block } from '@run-my-day/core/block';
import type { DayAndTimeVersion } from '@run-my-day/core/day-and-time';
import type { Label, LabelledTask, LabelsAfterChange } from '@run-my-day/core/label';
import type { Playlist } from '@run-my-day/core/playlist';
import type { RoutineRunStart, SavedEntries, SavedRoutine } from '@run-my-day/core/routine';
import { findRefusedEntryIds, findRefusedItemIds, toSendableEntries } from '@run-my-day/core/sync';
import type { Task } from '@run-my-day/core/task';
import type { PlayedTrack, TrackPlay } from '@run-my-day/core/track-play';
import type { TaskView } from '@run-my-day/core/task-view';
import { eq, inArray } from 'drizzle-orm';

import type {
  CopyReplacement,
  DeviceChange,
  DeviceDatabase,
  DeviceMomentSource,
  DeviceStoreInterface,
  DeviceTransaction,
  ServerCopy,
} from '../device-data.domain';
import { deviceTask, deviceTaskView, outboxEntry } from '../device-data.schema';
import { replaceDeviceCopy } from '../device-copy-rows.helpers';
import { readLabelledTasks, readLabels, saveLabelRows } from '../device-label-rows.helpers';
import { addPlayRow, readPlayedTracks } from '../device-played-track-rows.helpers';
import {
  saveBlockRow,
  savePlaylistRow,
  saveRoutineRow,
  saveRunStartRow,
  saveTaskRow,
  saveTaskViewRow,
} from '../device-saved-rows.helpers';
import {
  readBlockRows,
  readHistory,
  readLoads,
  readPlaylistRows,
  readRoutineRows,
  readTaskRows,
  readTaskViewRows,
  takeViewFromBlocks,
  toCurrentDeviceTask,
  toTaskFields,
  writeHistory,
} from '../device-store-rows.helpers';
import { toTaskValuesMoment, writeTaskValues } from '../device-task-values.helpers';
import { readStoredEntries } from './device-outbox.client';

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

  hasLoadedBlocks(): boolean {
    return readLoads(this.database).some(load => load.hasBlocks);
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
      takeViewFromBlocks(transaction, change.itemId);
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

  saveBlock(block: Block, change: DeviceChange): void {
    this.database.transaction(transaction => {
      saveBlockRow(transaction, block);
      queueChange(transaction, change);
    });
  }

  queueChange(change: DeviceChange): void {
    this.database.transaction(transaction => queueChange(transaction, change));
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
      const moment = toTaskValuesMoment(copy.history, this.momentSource);
      replaceDeviceCopy(transaction, { copy, refusedItemIds, moment });
      return 'replaced';
    });
  }
}

function queueChange(transaction: DeviceTransaction, { entry, itemId }: DeviceChange): void {
  const entries = readStoredEntries(transaction);
  const requeued = findRefusedEntryIds(entries, itemId);
  const isRequeued = inArray(outboxEntry.id, requeued);
  transaction.update(outboxEntry).set({ refusal: null }).where(isRequeued).run();
  transaction.insert(outboxEntry).values(entry).run();
}
