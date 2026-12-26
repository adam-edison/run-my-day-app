import type { DayAndTimeVersion } from '@run-my-day/core/day-and-time';
import type { SavedRoutine } from '@run-my-day/core/routine';
import type { Task } from '@run-my-day/core/task';
import type { TaskView } from '@run-my-day/core/task-view';
import { asc, gt, max } from 'drizzle-orm';

import type { DeviceDatabase, DeviceTransaction } from './device-data.domain';
import {
  deviceDayAndTimeVersion,
  deviceRoutine,
  deviceTask,
  deviceTaskView,
} from './device-data.schema';

const READ_PAGE_SIZE = 100;
const WRITE_PAGE_SIZE = 100;

export function toNextPosition(
  transaction: DeviceTransaction,
  table: typeof deviceTask | typeof deviceRoutine | typeof deviceTaskView
): number {
  const last = max(table.position);
  const row = transaction.select({ last }).from(table).get();
  return (row?.last ?? -1) + 1;
}

export function writeTasks(transaction: DeviceTransaction, tasks: Task[]): void {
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

export function writeRoutines(transaction: DeviceTransaction, saved: SavedRoutine[]): void {
  transaction.delete(deviceRoutine).run();
  saved.forEach((routine, position) =>
    transaction.insert(deviceRoutine).values({ id: routine.id, position, routine }).run()
  );
}

export function writeTaskViews(transaction: DeviceTransaction, taskViews: TaskView[]): void {
  transaction.delete(deviceTaskView).run();
  taskViews.forEach((taskView, position) =>
    transaction.insert(deviceTaskView).values({ id: taskView.id, position, taskView }).run()
  );
}

export function writeHistory(transaction: DeviceTransaction, history: DayAndTimeVersion[]): void {
  transaction.delete(deviceDayAndTimeVersion).run();
  history.forEach((version, position) =>
    transaction.insert(deviceDayAndTimeVersion).values({ position, version }).run()
  );
}

export function readTaskRows(database: DeviceDatabase | DeviceTransaction) {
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

export function readRoutineRows(database: DeviceDatabase | DeviceTransaction) {
  const byPosition = asc(deviceRoutine.position);
  return database.select().from(deviceRoutine).orderBy(byPosition).all();
}

export function readTaskViewRows(database: DeviceDatabase | DeviceTransaction) {
  const byPosition = asc(deviceTaskView.position);
  return database.select().from(deviceTaskView).orderBy(byPosition).all();
}
