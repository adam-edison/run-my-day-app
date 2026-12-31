import type { TaskListRange } from '@run-my-day/core/task-screen';
import type { PlacedTask } from '@run-my-day/core/task-view';
import { desc, eq, type SQL, sql } from 'drizzle-orm';

import type { DeviceDatabase } from './device-data.domain';
import { deviceTask, deviceTaskValues } from './device-data.schema';
import type { PlacedRead } from './device-task-list.domain';
import {
  isInManualPlace,
  toIdListCondition,
  toManualPlaces,
  toTaskOrder,
} from './device-task-query.helpers';

const isSameTask = eq(deviceTask.id, deviceTaskValues.id);

export function readPlacedRows(
  database: DeviceDatabase,
  { view, moment, condition, range, firstIds }: PlacedRead
): PlacedTask[] {
  const createdAt = sql<string>`${deviceTaskValues.createdAtOrder}`;
  const viewOrder = toTaskOrder(view, moment);
  const order = firstIds === undefined ? viewOrder : [toFirstOrder(firstIds), ...viewOrder];
  const places = toManualPlaces(view);
  const isInPlace = isInManualPlace();
  return database
    .select({ id: deviceTaskValues.id, createdAt })
    .from(deviceTaskValues)
    .innerJoin(deviceTask, isSameTask)
    .leftJoin(places, isInPlace)
    .where(condition)
    .orderBy(...order)
    .limit(range.end - range.start)
    .offset(range.start)
    .all();
}

export function readAllRows<Row>(
  pageSize: number,
  readRange: (range: TaskListRange) => Row[]
): Row[] {
  const rows: Row[] = [];

  for (;;) {
    const page = readRange({ start: rows.length, end: rows.length + pageSize });
    rows.push(...page);

    if (page.length < pageSize) {
      return rows;
    }
  }
}

function toFirstOrder(firstIds: string[]): SQL {
  const isFirst = toIdListCondition(firstIds);
  return desc(isFirst);
}
