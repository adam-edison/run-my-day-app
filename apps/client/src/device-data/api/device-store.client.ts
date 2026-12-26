import type { DayAndTimeVersion } from '@run-my-day/core/day-and-time';
import {
  type Routine,
  type RoutineRunStart,
  type SavedEntries,
  type SavedRoutine,
  withRunStart,
} from '@run-my-day/core/routine';
import {
  findRefusedEntryIds,
  findRefusedItemIds,
  toSendableEntries,
  toKeptCopy,
} from '@run-my-day/core/sync';
import type { Task } from '@run-my-day/core/task';
import { asc, eq, gt, inArray, max } from 'drizzle-orm';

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
import { readRoutineFields, readTaskFields } from '../device-fields.helpers';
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
    return rows.map(row => readTaskFields(row.task));
  }

  readTask(id: string): Task | null {
    const matchesTask = eq(deviceTask.id, id);
    const row = this.database.select().from(deviceTask).where(matchesTask).get();
    return row === undefined ? null : readTaskFields(row.task);
  }

  readSavedEntries(): SavedEntries {
    const tasks = this.readTasks();
    const routineRows = readRoutineRows(this.database);
    const taskPairs = tasks.map(task => [task.id, task] as const);
    const routinePairs = routineRows.map(row => [row.id, readRoutineFields(row.routine)] as const);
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
        const saved = readRoutineFields(row.routine);
        const routine = withRunStart(saved, runStart);
        transaction.update(deviceRoutine).set({ routine }).where(matchesRoutine).run();
      }

      queueChange(transaction, change);
    });
  }

  queueChange(change: DeviceChange): void {
    this.database.transaction(transaction => queueChange(transaction, change));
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

      const refusedItemIds = findRefusedItemIds(entries);
      const taskRows = readTaskRows(transaction);
      const routineRows = readRoutineRows(transaction);
      const server = { tasks, routines: routines.map(toSavedRoutine) };
      const device = {
        tasks: taskRows.map(row => row.task),
        routines: routineRows.map(row => readRoutineFields(row.routine)),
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

function writeTasks(transaction: DeviceTransaction, tasks: Task[]): void {
  transaction.delete(deviceTask).run();

  for (let start = 0; start < tasks.length; start += WRITE_PAGE_SIZE) {
    const rows = tasks.slice(start, start + WRITE_PAGE_SIZE).map((task, offset) => ({
      id: task.id,
      position: start + offset,
      task,
    }));
    transaction.insert(deviceTask).values(rows).run();
  }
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

const READ_PAGE_SIZE = 100;
const WRITE_PAGE_SIZE = 100;

function readTaskRows(database: DeviceDatabase | DeviceTransaction) {
  const rows: (typeof deviceTask.$inferSelect)[] = [];
  const byPosition = asc(deviceTask.position);
  let lastPosition = -1;

  for (;;) {
    const afterPosition = gt(deviceTask.position, lastPosition);
    const page = database
      .select()
      .from(deviceTask)
      .where(afterPosition)
      .orderBy(byPosition)
      .limit(READ_PAGE_SIZE)
      .all();
    rows.push(...page);
    const lastRow = page.at(-1);

    if (page.length < READ_PAGE_SIZE || lastRow === undefined) {
      return rows;
    }

    lastPosition = lastRow.position;
  }
}

function readRoutineRows(database: DeviceDatabase | DeviceTransaction) {
  const byPosition = asc(deviceRoutine.position);
  return database.select().from(deviceRoutine).orderBy(byPosition).all();
}
