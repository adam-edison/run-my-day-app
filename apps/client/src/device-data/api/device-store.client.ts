import type { Block } from '@run-my-day/core/block';
import type { DayAndTimeVersion } from '@run-my-day/core/day-and-time';
import type { Playlist } from '@run-my-day/core/playlist';
import {
  type RoutineRunStart,
  type SavedEntries,
  type SavedRoutine,
  withRunStart,
} from '@run-my-day/core/routine';
import { findRefusedEntryIds, findRefusedItemIds, toSendableEntries } from '@run-my-day/core/sync';
import type { Task } from '@run-my-day/core/task';
import type { TaskView } from '@run-my-day/core/task-view';
import { asc, eq, inArray } from 'drizzle-orm';

import type {
  CopyReplacement,
  DeviceChange,
  DeviceDatabase,
  DeviceMomentSource,
  DeviceStoreInterface,
  DeviceTransaction,
  ServerCopy,
} from '../device-data.domain';
import {
  deviceBlock,
  deviceDayAndTimeVersion,
  deviceLoad,
  devicePlaylist,
  deviceRoutine,
  deviceTask,
  deviceTaskView,
  outboxEntry,
} from '../device-data.schema';
import { replaceDeviceCopy } from '../device-copy-rows.helpers';
import {
  readBlockRows,
  readPlaylistRows,
  readRoutineRows,
  readTaskRows,
  readTaskViewRows,
  takeViewFromBlocks,
  toNextPosition,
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
    const loads = this.database.select().from(deviceLoad).all();
    return loads.length > 0;
  }

  hasLoadedTaskViews(): boolean {
    const loads = this.database.select().from(deviceLoad).all();
    return loads.some(load => load.hasTaskViews);
  }

  hasLoadedPlaylists(): boolean {
    const loads = this.database.select().from(deviceLoad).all();
    return loads.some(load => load.hasPlaylists);
  }

  hasLoadedBlocks(): boolean {
    const loads = this.database.select().from(deviceLoad).all();
    return loads.some(load => load.hasBlocks);
  }

  hasTasks(): boolean {
    const row = this.database.select({ id: deviceTask.id }).from(deviceTask).limit(1).get();
    return row !== undefined;
  }

  readTasks(): Task[] {
    const rows = readTaskRows(this.database);
    return rows.map(row => toTaskFields(row.task));
  }

  readTask(id: string): Task | null {
    const matchesTask = eq(deviceTask.id, id);
    const row = this.database.select().from(deviceTask).where(matchesTask).get();
    return row === undefined ? null : toTaskFields(row.task);
  }

  readSavedEntries(): SavedEntries {
    const tasks = this.readTasks();
    const routineRows = readRoutineRows(this.database);
    const taskPairs = tasks.map(task => [task.id, task] as const);
    const routinePairs = routineRows.map(row => [row.id, row.routine] as const);
    return { tasksById: new Map(taskPairs), routinesById: new Map(routinePairs) };
  }

  readTaskViews(): TaskView[] {
    const rows = readTaskViewRows(this.database);
    return rows.map(row => row.taskView);
  }

  readPlaylists(): Playlist[] {
    const rows = readPlaylistRows(this.database);
    return rows.map(row => row.playlist);
  }

  readBlocks(): Block[] {
    const rows = readBlockRows(this.database);
    return rows.map(row => row.block);
  }

  readHistory(): DayAndTimeVersion[] {
    const byPosition = asc(deviceDayAndTimeVersion.position);
    const rows = this.database.select().from(deviceDayAndTimeVersion).orderBy(byPosition).all();
    return rows.map(row => row.version);
  }

  saveTask(task: Task, change: DeviceChange): void {
    const history = this.readHistory();
    const moment = toTaskValuesMoment(history, this.momentSource);
    this.database.transaction(transaction => {
      writeTaskValues(transaction, task, moment);
      const position = toNextPosition(transaction, deviceTask);
      const values = { id: task.id, position, task };
      const update = { set: { task }, target: deviceTask.id };
      transaction.insert(deviceTask).values(values).onConflictDoUpdate(update).run();
      queueChange(transaction, change);
    });
  }

  saveRoutine(routine: SavedRoutine, change: DeviceChange): void {
    this.database.transaction(transaction => {
      const position = toNextPosition(transaction, deviceRoutine);
      const values = { id: routine.id, position, routine };
      const update = { set: { routine }, target: deviceRoutine.id };
      transaction.insert(deviceRoutine).values(values).onConflictDoUpdate(update).run();
      queueChange(transaction, change);
    });
  }

  saveRunStart(runStart: RoutineRunStart, change: DeviceChange): void {
    this.database.transaction(transaction => {
      const matchesRoutine = eq(deviceRoutine.id, runStart.routineId);
      const row = transaction.select().from(deviceRoutine).where(matchesRoutine).get();

      if (row !== undefined) {
        const routine = withRunStart(row.routine, runStart);
        transaction.update(deviceRoutine).set({ routine }).where(matchesRoutine).run();
      }

      queueChange(transaction, change);
    });
  }

  saveTaskView(taskView: TaskView, change: DeviceChange): void {
    this.database.transaction(transaction => {
      const position = toNextPosition(transaction, deviceTaskView);
      const values = { id: taskView.id, position, taskView };
      const update = { set: { taskView }, target: deviceTaskView.id };
      transaction.insert(deviceTaskView).values(values).onConflictDoUpdate(update).run();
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
      const position = toNextPosition(transaction, devicePlaylist);
      const values = { id: playlist.id, position, playlist };
      const update = { set: { playlist }, target: devicePlaylist.id };
      transaction.insert(devicePlaylist).values(values).onConflictDoUpdate(update).run();
      queueChange(transaction, change);
    });
  }

  saveBlock(block: Block, change: DeviceChange): void {
    this.database.transaction(transaction => {
      const position = toNextPosition(transaction, deviceBlock);
      const values = { id: block.id, position, block };
      const update = { set: { block }, target: deviceBlock.id };
      transaction.insert(deviceBlock).values(values).onConflictDoUpdate(update).run();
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
      const queuedEntries = toSendableEntries(entries);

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
