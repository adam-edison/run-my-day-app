import type {
  TaskListCounts,
  TaskListQuery,
  TaskListRange,
  TaskTitle,
} from '@run-my-day/core/task-screen';
import type { ManualOrderRequest, PlacedTask, TaskView } from '@run-my-day/core/task-view';
import { and, asc, count, not, type SQL, sql } from 'drizzle-orm';

import type { DeviceDatabase } from './device-data.domain';
import { deviceTask, deviceTaskValues } from './device-data.schema';
import { readAllRows, readPlacedRows } from './device-placed-tasks.helpers';
import type { TaskListMoment } from './device-task-list.domain';
import {
  isUnarchived,
  toAllTasksCondition,
  toIdListCondition,
  toSearchCondition,
  toViewCondition,
} from './device-task-query.helpers';
import { readTooLongStep, toQueryMoment, toShownCondition } from './device-view-tasks.helpers';

const PLACE_PAGE_SIZE = 1000;
const TITLE_PAGE_SIZE = 100;

export function readPlacedTasks(
  database: DeviceDatabase,
  query: TaskListQuery,
  moment: TaskListMoment
): PlacedTask[] {
  return readAllRows(PLACE_PAGE_SIZE, range =>
    readPlacedTaskRange(database, { query, moment, range })
  );
}

export function readPlacedTaskRange(
  database: DeviceDatabase,
  { query, moment, range }: { query: TaskListQuery; moment: TaskListMoment; range: TaskListRange }
): PlacedTask[] {
  const { view } = query;
  const condition = toMatchCondition(database, query, moment);
  const queryMoment = toQueryMoment(moment, view?.id ?? null);
  return readPlacedRows(database, { view, moment: queryMoment, condition, range });
}

export function readTaskListCounts(
  database: DeviceDatabase,
  query: TaskListQuery,
  moment: TaskListMoment
): TaskListCounts {
  const isInAllTasks = toAllTasksCondition(query.areDoneAndCanceledShown);
  const isListed = and(isInAllTasks, isUnarchived);
  const isMatch = toMatchCondition(database, query, moment);
  const savedCount = countTasks(database, undefined);
  const viewPairs = query.countedViews.map(({ sorts = [], ...view }) => {
    const isShown = toShownCondition(database, { ...view, sorts }, moment);
    return [view.id, countTasks(database, isShown)] as const;
  });
  return {
    savedCount,
    allTasksCount: countTasks(database, isListed),
    queriedCount: query.view === null ? countTasks(database, isInAllTasks) : savedCount,
    matchCount: countTasks(database, isMatch),
    viewCounts: Object.fromEntries(viewPairs),
    tooLongStep: readTooLongStep(database, query.view, moment),
  };
}

export function readJoinRequest(
  database: DeviceDatabase,
  { id, filter, manualOrder }: TaskView,
  moment: TaskListMoment
): ManualOrderRequest {
  const queryMoment = toQueryMoment(moment, id);
  const isInView = toViewCondition(filter, queryMoment);
  const isPlaced = toIdListCondition(manualOrder);
  const isNotPlaced = not(isPlaced);
  const condition = and(isInView, isNotPlaced);
  const view = { filter, sorts: [] };
  const rows = readAllRows(PLACE_PAGE_SIZE, range =>
    readPlacedRows(database, { view, moment: queryMoment, condition, range })
  );
  return { id, taskIds: rows.map(row => row.id) };
}

export function readTaskTitles(database: DeviceDatabase): TaskTitle[] {
  const title = sql<string>`json_extract(${deviceTask.task}, '$.title')`;
  const byPosition = asc(deviceTask.position);
  return readAllRows(TITLE_PAGE_SIZE, ({ start, end }) =>
    database
      .select({ id: deviceTask.id, title })
      .from(deviceTask)
      .orderBy(byPosition)
      .limit(end - start)
      .offset(start)
      .all()
  );
}

function toMatchCondition(
  database: DeviceDatabase,
  query: TaskListQuery,
  moment: TaskListMoment
): SQL | undefined {
  const { view, search, areDoneAndCanceledShown } = query;
  const isFound = toSearchCondition(search);

  if (view === null) {
    const isInAllTasks = toAllTasksCondition(areDoneAndCanceledShown);
    return and(isInAllTasks, isUnarchived, isFound);
  }

  const isShown = toShownCondition(database, view, moment);
  return and(isShown, isFound);
}

function countTasks(database: DeviceDatabase, condition: SQL | undefined): number {
  const tasks = count();
  const row = database.select({ tasks }).from(deviceTaskValues).where(condition).get();
  return row?.tasks ?? 0;
}
