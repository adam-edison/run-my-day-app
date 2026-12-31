import { compareListValues } from '@run-my-day/core/list-query';
import type { Task } from '@run-my-day/core/task';
import { asc, count, eq, sql } from 'drizzle-orm';

import type { DeviceTransaction } from './device-data.domain';
import { deviceTask, deviceTaskValues } from './device-data.schema';

export function toTitleOrders(tasks: Pick<Task, 'id' | 'title'>[]): Map<string, number> {
  const sortedTasks = [...tasks].sort((first, second) =>
    compareListValues(first.title, second.title)
  );
  const orders = new Map<string, number>();
  let order = 0;
  let previousTitle = sortedTasks[0]?.title ?? '';

  for (const { id, title } of sortedTasks) {
    order += compareListValues(previousTitle, title) === 0 ? 0 : 1;
    previousTitle = title;
    orders.set(id, order);
  }

  return orders;
}

export function toTitleOrder(
  transaction: DeviceTransaction,
  { id, title }: Pick<Task, 'id' | 'title'>
): number | null {
  const saved = readTitleOfTask(transaction, id);
  return saved?.title === title ? saved.order : findTitleOrder(transaction, title);
}

function findTitleOrder(transaction: DeviceTransaction, title: string): number | null {
  const index = findTitleIndex(transaction, title);
  const before = index === 0 ? undefined : readPlacedTitle(transaction, index - 1);
  const after = readPlacedTitle(transaction, index);

  if (after !== undefined && compareListValues(title, after.title) === 0) {
    return after.order;
  }

  return toOrderBetween(before?.order, after?.order);
}

function findTitleIndex(transaction: DeviceTransaction, title: string): number {
  let start = 0;
  let end = countTitles(transaction);

  while (start < end) {
    const middle = Math.floor((start + end) / 2);
    const placed = readPlacedTitle(transaction, middle);
    const isAfterPlaced = compareListValues(title, placed?.title ?? '') > 0;
    start = isAfterPlaced ? middle + 1 : start;
    end = isAfterPlaced ? end : middle;
  }

  return start;
}

function countTitles(transaction: DeviceTransaction): number {
  const titles = count();
  return transaction.select({ titles }).from(deviceTaskValues).get()?.titles ?? 0;
}

function readPlacedTitle(transaction: DeviceTransaction, index: number) {
  const byOrder = asc(deviceTaskValues.titleOrder);
  return selectTitles(transaction).orderBy(byOrder).limit(1).offset(index).get();
}

function readTitleOfTask(transaction: DeviceTransaction, id: string) {
  const isTask = eq(deviceTaskValues.id, id);
  return selectTitles(transaction).where(isTask).get();
}

function selectTitles(transaction: DeviceTransaction) {
  const isSameTask = eq(deviceTask.id, deviceTaskValues.id);
  return transaction
    .select({
      title: sql<string>`json_extract(${deviceTask.task}, '$.title')`,
      order: sql<number>`${deviceTaskValues.titleOrder}`,
    })
    .from(deviceTaskValues)
    .innerJoin(deviceTask, isSameTask);
}

function toOrderBetween(before: number | undefined, after: number | undefined): number | null {
  if (before === undefined) {
    return after === undefined ? 0 : after - 1;
  }

  if (after === undefined) {
    return before + 1;
  }

  const order = (before + after) / 2;
  return order === before || order === after ? null : order;
}
