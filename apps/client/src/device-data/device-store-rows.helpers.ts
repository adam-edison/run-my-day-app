import type { DayAndTimeVersion } from '@run-my-day/core/day-and-time';
import { firstMediaButtons, type MediaButtons } from '@run-my-day/core/media-buttons';
import type { SavedRoutine } from '@run-my-day/core/routine';
import {
  optionalDueSchema,
  optionalRepeatSchema,
  type Task,
  toCurrentTask,
} from '@run-my-day/core/task';
import type { TaskView } from '@run-my-day/core/task-view';
import { asc, gt, inArray, max } from 'drizzle-orm';

import type { DeviceDatabase, DeviceTransaction, TaskValuesMoment } from './device-data.domain';
import {
  deviceDayAndTimeVersion,
  deviceMediaButtons,
  deviceRoutine,
  deviceTask,
  deviceTaskView,
} from './device-data.schema';

const READ_PAGE_SIZE = 100;
export const WRITE_PAGE_SIZE = 100;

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

export function writeMediaButtons(transaction: DeviceTransaction, buttons: MediaButtons): void {
  transaction.delete(deviceMediaButtons).run();
  transaction.insert(deviceMediaButtons).values({ id: 1, buttons }).run();
}

export function readMediaButtons(database: DeviceDatabase): MediaButtons {
  const row = database.select().from(deviceMediaButtons).get();
  return row?.buttons ?? firstMediaButtons;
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

export function readTasksById(database: DeviceDatabase | DeviceTransaction, ids: string[]): Task[] {
  const tasksById = new Map<string, Task>();

  for (let start = 0; start < ids.length; start += READ_PAGE_SIZE) {
    const pageIds = ids.slice(start, start + READ_PAGE_SIZE);
    const isOnPage = inArray(deviceTask.id, pageIds);
    const rows = database.select().from(deviceTask).where(isOnPage).all();
    const tasks = rows.map(row => toTaskFields(row.task));
    tasks.forEach(task => tasksById.set(task.id, task));
  }

  return ids.flatMap(id => tasksById.get(id) ?? []);
}

export function toTaskFields(task: Task): Task {
  const steps = task.steps.map(step => ({
    ...step,
    groupId: step.groupId ?? null,
    finishedRounds: step.finishedRounds ?? 0,
    finishedLoops: step.finishedLoops ?? 0,
  }));
  const groups = (task.groups ?? []).map(group => ({ ...group, position: group.position ?? 0 }));
  return {
    ...task,
    completionCount: task.completionCount ?? 0,
    groups,
    steps,
    due: optionalDueSchema.parse(task.due),
    repeat: optionalRepeatSchema.parse(task.repeat),
  };
}

export function toCurrentDeviceTask(
  task: Task,
  { versions, now }: Pick<TaskValuesMoment, 'versions' | 'now'>
): Task {
  const [first, ...later] = versions;
  return first === undefined ? task : toCurrentTask(task, { history: [first, ...later], now });
}

export function readRoutineRows(database: DeviceDatabase | DeviceTransaction) {
  const byPosition = asc(deviceRoutine.position);
  return database.select().from(deviceRoutine).orderBy(byPosition).all();
}

export function readRoutineTaskIds(database: DeviceDatabase): string[] {
  const entries = readRoutineRows(database).flatMap(row => row.routine.entries);
  return entries.flatMap(entry => ('taskId' in entry ? [entry.taskId] : []));
}

export function readTaskViewRows(database: DeviceDatabase | DeviceTransaction) {
  const byPosition = asc(deviceTaskView.position);
  return database.select().from(deviceTaskView).orderBy(byPosition).all();
}
