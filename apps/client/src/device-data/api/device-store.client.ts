import type { DayAndTimeVersion } from '@run-my-day/core/day-and-time';
import type { Routine, SavedEntries, SavedRoutine } from '@run-my-day/core/routine';
import {
  findRefusedEntryIds,
  findRefusedItemIds,
  toSendableEntries,
  toKeptCopy,
} from '@run-my-day/core/sync';
import { optionalDueSchema, optionalRepeatSchema, type Task } from '@run-my-day/core/task';
import type { TaskView } from '@run-my-day/core/task-view';
import { asc, eq, inArray } from 'drizzle-orm';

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
  deviceTaskView,
  outboxEntry,
} from '../device-data.schema';
import {
  readRoutineRows,
  readTaskRows,
  readTaskViewRows,
  toNextPosition,
  writeHistory,
  writeRoutines,
  writeTasks,
  writeTaskViews,
} from '../device-store-rows.helpers';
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

  hasLoadedTaskViews(): boolean {
    const loads = this.database.select().from(deviceLoad).all();
    return loads.some(load => load.hasTaskViews);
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
    const routinePairs = routineRows.map(row => [row.id, row.routine] as const);
    return { tasksById: new Map(taskPairs), routinesById: new Map(routinePairs) };
  }

  readTaskViews(): TaskView[] {
    const rows = readTaskViewRows(this.database);
    return rows.map(row => row.taskView);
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
      const taskRows = readTaskRows(transaction);
      const routineRows = readRoutineRows(transaction);
      const taskViewRows = readTaskViewRows(transaction);
      const routines = copy.routines.map(toSavedRoutine);
      const server = { tasks: copy.tasks, routines, taskViews: copy.taskViews };
      const device = {
        tasks: taskRows.map(row => row.task),
        routines: routineRows.map(row => row.routine),
        taskViews: taskViewRows.map(row => row.taskView),
      };
      const kept = toKeptCopy(server, device, refusedItemIds);
      writeTasks(transaction, kept.tasks);
      writeRoutines(transaction, kept.routines);
      writeTaskViews(transaction, kept.taskViews);
      writeHistory(transaction, copy.history);
      transaction.delete(deviceLoad).run();
      const load = { id: 1, loadedAt: copy.loadedAt, hasTaskViews: true };
      transaction.insert(deviceLoad).values(load).run();
      return 'replaced';
    });
  }
}

function readTaskFields(task: Task): Task {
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

function queueChange(transaction: DeviceTransaction, { entry, itemId }: DeviceChange): void {
  const entries = readStoredEntries(transaction);
  const requeued = findRefusedEntryIds(entries, itemId);
  const isRequeued = inArray(outboxEntry.id, requeued);
  transaction.update(outboxEntry).set({ refusal: null }).where(isRequeued).run();
  transaction.insert(outboxEntry).values(entry).run();
}

function toSavedRoutine({ entries, ...routine }: Routine): SavedRoutine {
  const savedEntries = entries.map(entry =>
    'task' in entry
      ? { id: entry.id, taskId: entry.task.id }
      : { id: entry.id, routineId: entry.routine.id }
  );
  return { ...routine, entries: savedEntries };
}
