import type { DayAndTimeVersion } from '@run-my-day/core/day-and-time';
import type { Playlist } from '@run-my-day/core/playlist';
import type { SavedRoutine } from '@run-my-day/core/routine';
import {
  optionalDueSchema,
  optionalRepeatSchema,
  type Task,
  toCurrentTask,
} from '@run-my-day/core/task';
import type { TaskView } from '@run-my-day/core/task-view';
import { asc, eq, gt, inArray, max } from 'drizzle-orm';

import type {
  DeviceDatabase,
  DeviceTransaction,
  TaskReplacement,
  TaskValuesMoment,
} from './device-data.domain';
import {
  deviceDayAndTimeVersion,
  deviceLoad,
  devicePlaylist,
  deviceRoutine,
  deviceTask,
  deviceTaskView,
} from './device-data.schema';

const READ_PAGE_SIZE = 100;
export const WRITE_PAGE_SIZE = 100;

export function toNextPosition(
  transaction: DeviceTransaction,
  table: typeof deviceTask | typeof deviceRoutine | typeof deviceTaskView | typeof devicePlaylist
): number {
  const last = max(table.position);
  const row = transaction.select({ last }).from(table).get();
  return (row?.last ?? -1) + 1;
}

export function replaceTasks(transaction: DeviceTransaction, replacement: TaskReplacement): void {
  if (!hasSameOrder(replacement)) {
    writeAllTasks(transaction, replacement.after);
    return;
  }

  for (const task of listChangedTasks(replacement)) {
    const isTask = eq(deviceTask.id, task.id);
    transaction.update(deviceTask).set({ task }).where(isTask).run();
  }
}

export function listChangedTasks({ before, after }: TaskReplacement): Task[] {
  const textPairs = before.map(task => [task.id, JSON.stringify(task)] as const);
  const textsBefore = new Map(textPairs);
  return after.filter(task => textsBefore.get(task.id) !== JSON.stringify(task));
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

export function writePlaylists(transaction: DeviceTransaction, playlists: Playlist[]): void {
  transaction.delete(devicePlaylist).run();
  playlists.forEach((playlist, position) =>
    transaction.insert(devicePlaylist).values({ id: playlist.id, position, playlist }).run()
  );
}

export function writeHistory(transaction: DeviceTransaction, history: DayAndTimeVersion[]): void {
  const saved = readHistory(transaction);

  if (JSON.stringify(saved) === JSON.stringify(history)) {
    return;
  }

  transaction.delete(deviceDayAndTimeVersion).run();
  history.forEach((version, position) =>
    transaction.insert(deviceDayAndTimeVersion).values({ position, version }).run()
  );
}

export function readHistory(database: DeviceDatabase | DeviceTransaction): DayAndTimeVersion[] {
  const byPosition = asc(deviceDayAndTimeVersion.position);
  const rows = database.select().from(deviceDayAndTimeVersion).orderBy(byPosition).all();
  return rows.map(row => row.version);
}

export function readLoads(database: DeviceDatabase | DeviceTransaction) {
  return database.select().from(deviceLoad).all();
}

export function writeLoad(transaction: DeviceTransaction, loadedAt: string): void {
  const loaded = { hasTaskViews: true, hasPlaylists: true, hasLabels: true };
  transaction.delete(deviceLoad).run();
  transaction
    .insert(deviceLoad)
    .values({ id: 1, loadedAt, ...loaded })
    .run();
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
  const rows = database.select().from(deviceRoutine).orderBy(byPosition).all();
  return rows.map(row => ({ ...row, routine: toRoutineFields(row.routine) }));
}

export function readRoutineTaskIds(database: DeviceDatabase): string[] {
  const entries = readRoutineRows(database).flatMap(row => row.routine.entries);
  return entries.flatMap(entry => ('taskId' in entry ? [entry.taskId] : []));
}

export function readTaskViewRows(database: DeviceDatabase | DeviceTransaction) {
  const byPosition = asc(deviceTaskView.position);
  return database.select().from(deviceTaskView).orderBy(byPosition).all();
}

export function readPlaylistRows(database: DeviceDatabase | DeviceTransaction) {
  const byPosition = asc(devicePlaylist.position);
  const ids = database
    .select({ id: devicePlaylist.id })
    .from(devicePlaylist)
    .orderBy(byPosition)
    .all();
  return ids.flatMap(({ id }) => {
    const isPlaylist = eq(devicePlaylist.id, id);
    const rows = database.select().from(devicePlaylist).where(isPlaylist).all();
    return rows.map(row => ({ ...row, playlist: toPlaylistFields(row.playlist) }));
  });
}

function toPlaylistFields(playlist: Playlist): Playlist {
  return { ...playlist, order: playlist.order ?? 'inOrder' };
}

function toRoutineFields(routine: SavedRoutine): SavedRoutine {
  return { ...routine, lastRunAt: routine.lastRunAt ?? null };
}

function hasSameOrder({ before, after }: TaskReplacement): boolean {
  return before.length === after.length && after.every(({ id }, index) => before[index]?.id === id);
}

function writeAllTasks(transaction: DeviceTransaction, tasks: Task[]): void {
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
