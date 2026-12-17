import type { DayAndTimeVersion } from '@run-my-day/core/day-and-time';
import type { Routine, SavedEntries, SavedRoutine } from '@run-my-day/core/routine';
import {
  findRefusedEntryIds,
  findKeptVersionItemIds,
  toSendableEntries,
  withoutDeletedEntries,
  toKeptCopy,
} from '@run-my-day/core/sync';
import type { Task } from '@run-my-day/core/task';
import { asc, eq, inArray, max } from 'drizzle-orm';

import type {
  CopyReplacement,
  DeviceChange,
  DeviceDatabase,
  DeviceStoreInterface,
  DeviceTransaction,
  ServerCopy,
} from '../device-data.domain';
import {
  deviceDayAndTimeVersion,
  deviceLoad,
  deviceRoutine,
  deviceTask,
  outboxEntry,
} from '../device-data.schema';
import { readStoredEntries } from './device-outbox.client';

export class DeviceStoreClient implements DeviceStoreInterface {
  private readonly database: DeviceDatabase;

  constructor(database: DeviceDatabase) {
    this.database = database;
  }

  hasLoaded(): boolean {
    const loads = this.database.select().from(deviceLoad).all();
    return loads.length > 0;
  }

  readTasks(): Task[] {
    const rows = readTaskRows(this.database);
    return rows.map(row => row.task);
  }

  readTask(id: string): Task | null {
    const matchesTask = eq(deviceTask.id, id);
    const row = this.database.select().from(deviceTask).where(matchesTask).get();
    return row?.task ?? null;
  }

  readSavedEntries(): SavedEntries {
    const tasks = this.readTasks();
    const routineRows = readRoutineRows(this.database);
    const taskPairs = tasks.map(task => [task.id, task] as const);
    const routinePairs = routineRows.map(row => [row.id, row.routine] as const);
    return { tasksById: new Map(taskPairs), routinesById: new Map(routinePairs) };
  }

  readHistory(): DayAndTimeVersion[] {
    const byPosition = asc(deviceDayAndTimeVersion.position);
    const rows = this.database.select().from(deviceDayAndTimeVersion).orderBy(byPosition).all();
    return rows.map(row => row.version);
  }

  saveTask(task: Task, change: DeviceChange): void {
    this.database.transaction(transaction => {
      const position = toNextPosition(transaction, deviceTask);
      const values = { id: task.id, position, task };
      const update = { set: { task }, target: deviceTask.id };
      transaction.insert(deviceTask).values(values).onConflictDoUpdate(update).run();
      queueChange(transaction, change);
    });
  }

  deleteTask(id: string, change: DeviceChange): void {
    const matchesTask = eq(deviceTask.id, id);
    this.database.transaction(transaction => {
      transaction.delete(deviceTask).where(matchesTask).run();
      removeEntriesOf(transaction, id);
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

  deleteRoutine(id: string, change: DeviceChange): void {
    this.database.transaction(transaction => {
      removeEntriesOf(transaction, id);
      queueChange(transaction, change);
    });
  }

  saveHistory(history: DayAndTimeVersion[]): void {
    this.database.transaction(transaction => writeHistory(transaction, history));
  }

  replaceWithServerCopy({ tasks, routines, history, loadedAt }: ServerCopy): CopyReplacement {
    return this.database.transaction(transaction => {
      const entries = readStoredEntries(transaction);
      const queuedEntries = toSendableEntries(entries);

      if (queuedEntries.length > 0) {
        return 'keptForQueuedChanges';
      }

      const refusedItemIds = findKeptVersionItemIds(entries);
      const taskRows = readTaskRows(transaction);
      const routineRows = readRoutineRows(transaction);
      const server = { tasks, routines: routines.map(toSavedRoutine) };
      const device = {
        tasks: taskRows.map(row => row.task),
        routines: routineRows.map(row => row.routine),
      };
      const kept = toKeptCopy(server, device, refusedItemIds);
      writeTasks(transaction, kept.tasks);
      writeRoutines(transaction, kept.routines);
      writeHistory(transaction, history);
      transaction.delete(deviceLoad).run();
      transaction.insert(deviceLoad).values({ id: 1, loadedAt }).run();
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

function toNextPosition(
  transaction: DeviceTransaction,
  table: typeof deviceTask | typeof deviceRoutine
): number {
  const last = max(table.position);
  const row = transaction.select({ last }).from(table).get();
  return (row?.last ?? -1) + 1;
}

function removeEntriesOf(transaction: DeviceTransaction, id: string): void {
  const rows = readRoutineRows(transaction);
  const savedRoutines = rows.map(row => row.routine);
  const routines = withoutDeletedEntries(savedRoutines, id);
  transaction.delete(deviceRoutine).run();
  routines.forEach((routine, position) =>
    transaction.insert(deviceRoutine).values({ id: routine.id, position, routine }).run()
  );
}

function writeTasks(transaction: DeviceTransaction, tasks: Task[]): void {
  transaction.delete(deviceTask).run();
  tasks.forEach((task, position) =>
    transaction.insert(deviceTask).values({ id: task.id, position, task }).run()
  );
}

function writeRoutines(transaction: DeviceTransaction, saved: SavedRoutine[]): void {
  transaction.delete(deviceRoutine).run();
  saved.forEach((routine, position) =>
    transaction.insert(deviceRoutine).values({ id: routine.id, position, routine }).run()
  );
}

function writeHistory(transaction: DeviceTransaction, history: DayAndTimeVersion[]): void {
  transaction.delete(deviceDayAndTimeVersion).run();
  history.forEach((version, position) =>
    transaction.insert(deviceDayAndTimeVersion).values({ position, version }).run()
  );
}

function toSavedRoutine({ entries, ...routine }: Routine): SavedRoutine {
  const savedEntries = entries.map(entry =>
    'task' in entry
      ? { id: entry.id, taskId: entry.task.id }
      : { id: entry.id, routineId: entry.routine.id }
  );
  return { ...routine, entries: savedEntries };
}

function readTaskRows(database: DeviceDatabase | DeviceTransaction) {
  const byPosition = asc(deviceTask.position);
  return database.select().from(deviceTask).orderBy(byPosition).all();
}

function readRoutineRows(database: DeviceDatabase | DeviceTransaction) {
  const byPosition = asc(deviceRoutine.position);
  return database.select().from(deviceRoutine).orderBy(byPosition).all();
}
