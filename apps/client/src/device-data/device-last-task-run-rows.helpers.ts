import type { LoggedRunEnd } from '@run-my-day/core/routine-run';
import {
  type LastTaskRun,
  listBackgroundPlays,
  listRecordPlays,
  listRunPlays,
  listSkippedTasks,
  listTaskSkips,
  type SkippedTask,
  toLastTaskRuns,
  toNewestTaskRuns,
  toSkippedTaskMap,
} from '@run-my-day/core/skipped-task';
import { asc } from 'drizzle-orm';

import type { DeviceDatabase, DeviceTransaction, TaskValuesMoment } from './device-data.domain';
import { deviceRun } from './device-data.schema';
import { deviceLastTaskRun } from './device-last-task-run.schema';
import { readRun } from './device-run-items.helpers';
import { readTasks } from './device-run-rows.helpers';
import { readTasksById, toCurrentDeviceTask } from './device-store-rows.helpers';
import { readInPages, ROWS_PER_READ, toPages } from './table-pages';

export function readSkippedTasks(database: DeviceDatabase): SkippedTask[] {
  return database.transaction(transaction => {
    const saved = readLastTaskRuns(transaction);
    const played = readTaskRunsOnDevice(transaction);
    const newest = toNewestTaskRuns(saved, played);
    return listSkippedTasks(newest);
  });
}

export function readShownSkippedTasks(
  database: DeviceDatabase,
  moment: TaskValuesMoment
): SkippedTask[] {
  const skippedTasks = readSkippedTasks(database);
  const skippedById = toSkippedTaskMap(skippedTasks);
  const tasks = readTasksById(database, [...skippedById.keys()]);
  const currentTasks = tasks.map(task => toCurrentDeviceTask(task, moment));
  return currentTasks.flatMap(task => listTaskSkips(task, skippedById));
}

export function writeLastTaskRuns(transaction: DeviceTransaction, runs: LastTaskRun[]): void {
  transaction.delete(deviceLastTaskRun).run();
  toPages(runs).forEach(page => transaction.insert(deviceLastTaskRun).values(page).run());
}

export function addEndedTaskRuns(
  transaction: DeviceTransaction,
  { runId, stepRuns }: LoggedRunEnd
): void {
  const saved = readLastTaskRuns(transaction);
  const plays = listRecordPlays(runId, stepRuns);
  const played = toLastTaskRuns(plays);
  const newest = toNewestTaskRuns(saved, played);
  writeLastTaskRuns(transaction, newest);
}

function readTaskRunsOnDevice(transaction: DeviceTransaction): LastTaskRun[] {
  const rows = transaction.select({ id: deviceRun.id }).from(deviceRun).all();
  const runs = rows.map(({ id }) => readRun(transaction, id));
  const background = readTasks(transaction);
  return toLastTaskRuns([
    ...runs.flatMap(listRunPlays),
    ...background.flatMap(listBackgroundPlays),
  ]);
}

function readLastTaskRuns(transaction: DeviceTransaction): LastTaskRun[] {
  const byTask = asc(deviceLastTaskRun.taskId);
  return readInPages(offset =>
    transaction
      .select()
      .from(deviceLastTaskRun)
      .orderBy(byTask)
      .limit(ROWS_PER_READ)
      .offset(offset)
      .all()
  );
}
