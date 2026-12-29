import { toTaskTexts } from '@run-my-day/core/announcement';
import {
  type DayAndTimeVersion,
  toDayAndTimeHistory,
  toUserDate,
  toVersionAt,
} from '@run-my-day/core/day-and-time';
import type { Task } from '@run-my-day/core/task';
import { toTaskViewValues } from '@run-my-day/core/task-view';
import { eq, inArray, lt, notInArray, or } from 'drizzle-orm';

import type {
  DeviceDatabase,
  DeviceMomentSource,
  DeviceTransaction,
  TaskReplacement,
  TaskValuesMoment,
} from './device-data.domain';
import { deviceTask, deviceTaskValues, deviceTaskValuesMoment } from './device-data.schema';
import {
  readTaskRows,
  readTasksById,
  toCurrentDeviceTask,
  toTaskFields,
  WRITE_PAGE_SIZE,
} from './device-store-rows.helpers';
import { toTitleOrder, toTitleOrders } from './device-title-order.helpers';

export function toTaskValuesMoment(
  versions: DayAndTimeVersion[],
  { clock, deviceTimeZone }: DeviceMomentSource
): TaskValuesMoment {
  const now = clock.now().toISOString();
  const timeZone = deviceTimeZone.readTimeZone();
  const history = toDayAndTimeHistory(versions, timeZone);
  const settings = JSON.stringify([versions, toVersionAt(history, now)]);
  return { versions, history, now, today: toUserDate(history, now), settings };
}

export function replaceTaskValues(
  transaction: DeviceTransaction,
  { before, after }: TaskReplacement,
  moment: TaskValuesMoment
): void {
  const textPairs = before.map(task => [task.id, JSON.stringify(task)] as const);
  const textsBefore = new Map(textPairs);
  const changed = after.filter(task => textsBefore.get(task.id) !== JSON.stringify(task));
  const written = transaction.select().from(deviceTaskValuesMoment).get();
  const isSameMoment = written?.settings === moment.settings && written.today === moment.today;

  if (!isSameMoment || changed.length > WRITE_PAGE_SIZE) {
    const tasks = after.map(toTaskFields);
    writeAllTaskValues(transaction, tasks, moment);
    return;
  }

  const savedIds = transaction.select({ id: deviceTask.id }).from(deviceTask);
  const changedIds = changed.map(task => task.id);
  const isRemoved = notInArray(deviceTaskValues.id, savedIds);
  const isChanged = inArray(deviceTaskValues.id, changedIds);
  const isOutdated = or(isRemoved, isChanged);
  transaction.delete(deviceTaskValues).where(isOutdated).run();
  changed.forEach(task => {
    const fields = toTaskFields(task);
    writeTaskValues(transaction, fields, moment);
  });
}

export function writeTaskValues(
  transaction: DeviceTransaction,
  task: Task,
  moment: TaskValuesMoment
): void {
  const titleOrder = toTitleOrder(transaction, task.title);
  const values = { ...toValuesRow(task, moment), titleOrder: titleOrder ?? 0 };
  const update = { set: values, target: deviceTaskValues.id };
  transaction.insert(deviceTaskValues).values(values).onConflictDoUpdate(update).run();

  if (titleOrder === null) {
    transaction.delete(deviceTaskValuesMoment).run();
  }
}

export function refreshTaskValues(database: DeviceDatabase, moment: TaskValuesMoment): void {
  const written = database.select().from(deviceTaskValuesMoment).get();
  const isSameSettings = written?.settings === moment.settings;

  if (isSameSettings && written.today === moment.today) {
    return;
  }

  database.transaction(transaction => {
    if (isSameSettings && written.today < moment.today) {
      updateStaleValues(transaction, moment);
      return;
    }

    const tasks = readTaskRows(transaction).map(row => toTaskFields(row.task));
    writeAllTaskValues(transaction, tasks, moment);
  });
}

function writeAllTaskValues(
  transaction: DeviceTransaction,
  tasks: Task[],
  moment: TaskValuesMoment
): void {
  transaction.delete(deviceTaskValues).run();
  const titleOrders = toTitleOrders(tasks);

  for (let start = 0; start < tasks.length; start += WRITE_PAGE_SIZE) {
    const rows = tasks.slice(start, start + WRITE_PAGE_SIZE).map(task => ({
      ...toValuesRow(task, moment),
      titleOrder: titleOrders.get(task.id) ?? 0,
    }));
    transaction.insert(deviceTaskValues).values(rows).run();
  }

  writeValuesMoment(transaction, moment);
}

function updateStaleValues(transaction: DeviceTransaction, moment: TaskValuesMoment): void {
  const isStale = lt(deviceTaskValues.staleAfter, moment.today);
  const rows = transaction
    .select({ id: deviceTaskValues.id })
    .from(deviceTaskValues)
    .where(isStale)
    .all();
  const ids = rows.map(row => row.id);
  readTasksById(transaction, ids).forEach(task => {
    const { id, ...values } = toValuesRow(task, moment);
    const matchesTask = eq(deviceTaskValues.id, id);
    transaction.update(deviceTaskValues).set(values).where(matchesTask).run();
  });
  writeValuesMoment(transaction, moment);
}

function writeValuesMoment(
  transaction: DeviceTransaction,
  { settings, today }: TaskValuesMoment
): void {
  transaction.delete(deviceTaskValuesMoment).run();
  transaction.insert(deviceTaskValuesMoment).values({ id: 1, settings, today }).run();
}

function toValuesRow(task: Task, moment: TaskValuesMoment) {
  const current = toCurrentDeviceTask(task, moment);
  const values = toTaskViewValues(current, moment);
  const { filterValues, sortValues, searchText, staleAfter } = values;
  return {
    id: task.id,
    searchText,
    staleAfter,
    speechTexts: toTaskTexts(current),
    ...filterValues,
    statusOrder: sortValues.status,
    priorityOrder: sortValues.priority,
    dueOrder: sortValues.due,
    repeatOrder: sortValues.repeat,
    estimateOrder: sortValues.estimate,
    stepsOrder: sortValues.steps,
    createdAtOrder: sortValues.createdAt,
  };
}
