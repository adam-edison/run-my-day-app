import type {
  TaskListCounts,
  TaskListQuery,
  TaskListRange,
  TaskTitle,
} from '@run-my-day/core/task-screen';
import type { ManualOrderRequest, PlacedTask, TaskView } from '@run-my-day/core/task-view';
import { and, asc, count, eq, inArray, not, type SQL, sql } from 'drizzle-orm';

import type { DeviceDatabase, TaskQueryMoment } from './device-data.domain';
import { deviceTask, deviceTaskValues } from './device-data.schema';
import {
  isInManualPlace,
  isUnarchived,
  toAllTasksCondition,
  toIdListCondition,
  toManualPlaces,
  toSearchCondition,
  toTaskOrder,
  toViewCondition,
} from './device-task-query.helpers';

const PLACE_PAGE_SIZE = 1000;
const TITLE_PAGE_SIZE = 100;
const SPEECH_PAGE_SIZE = 200;

const isSameTask = eq(deviceTask.id, deviceTaskValues.id);

export function readPlacedTasks(
  database: DeviceDatabase,
  query: TaskListQuery,
  moment: TaskQueryMoment
): PlacedTask[] {
  return readAllRows(PLACE_PAGE_SIZE, range =>
    readPlacedTaskRange(database, { query, moment, range })
  );
}

export function readPlacedTaskRange(
  database: DeviceDatabase,
  { query, moment, range }: { query: TaskListQuery; moment: TaskQueryMoment; range: TaskListRange }
): PlacedTask[] {
  const createdAt = sql<string>`${deviceTaskValues.createdAtOrder}`;
  const isMatch = toMatchCondition(query, moment);
  const order = toTaskOrder(query.view, moment);
  const places = toManualPlaces(query.view);
  const isInPlace = isInManualPlace();
  return database
    .select({ id: deviceTaskValues.id, createdAt })
    .from(deviceTaskValues)
    .innerJoin(deviceTask, isSameTask)
    .leftJoin(places, isInPlace)
    .where(isMatch)
    .orderBy(...order)
    .limit(range.end - range.start)
    .offset(range.start)
    .all();
}

export function readTaskListCounts(
  database: DeviceDatabase,
  query: TaskListQuery,
  moment: TaskQueryMoment
): TaskListCounts {
  const isInAllTasks = toAllTasksCondition(query.areDoneAndCanceledShown);
  const isListed = and(isInAllTasks, isUnarchived);
  const isMatch = toMatchCondition(query, moment);
  const savedCount = countTasks(database, undefined);
  const viewPairs = query.countedViews.map(({ id, filter }) => {
    const isInView = toViewCondition(filter, moment);
    return [id, countTasks(database, isInView)] as const;
  });
  return {
    savedCount,
    allTasksCount: countTasks(database, isListed),
    queriedCount: query.view === null ? countTasks(database, isInAllTasks) : savedCount,
    matchCount: countTasks(database, isMatch),
    viewCounts: Object.fromEntries(viewPairs),
  };
}

export function readJoinRequest(
  database: DeviceDatabase,
  { id, filter, manualOrder }: TaskView,
  moment: TaskQueryMoment
): ManualOrderRequest {
  const isInView = toViewCondition(filter, moment);
  const isPlaced = toIdListCondition(manualOrder);
  const isNotPlaced = not(isPlaced);
  const isJoined = and(isInView, isNotPlaced);
  const order = toTaskOrder({ filter, sorts: [] }, moment);
  const rows = readAllRows(PLACE_PAGE_SIZE, ({ start, end }) =>
    database
      .select({ id: deviceTaskValues.id })
      .from(deviceTaskValues)
      .innerJoin(deviceTask, isSameTask)
      .where(isJoined)
      .orderBy(...order)
      .limit(end - start)
      .offset(start)
      .all()
  );
  return { id, taskIds: rows.map(row => row.id) };
}

export function readOpenTaskIds(database: DeviceDatabase): string[] {
  const isOpen = inArray(deviceTaskValues.status, ['ready', 'started']);
  const byPosition = asc(deviceTask.position);
  const rows = database
    .select({ id: deviceTaskValues.id })
    .from(deviceTaskValues)
    .innerJoin(deviceTask, isSameTask)
    .where(isOpen)
    .orderBy(byPosition)
    .all();
  return rows.map(row => row.id);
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

export function readTaskSpeechTexts(database: DeviceDatabase): Map<string, string[]> {
  const byId = asc(deviceTaskValues.id);
  const rows = readAllRows(SPEECH_PAGE_SIZE, ({ start, end }) =>
    database
      .select({ id: deviceTaskValues.id, speechTexts: deviceTaskValues.speechTexts })
      .from(deviceTaskValues)
      .orderBy(byId)
      .limit(end - start)
      .offset(start)
      .all()
  );
  const pairs = rows.map(({ id, speechTexts }) => [id, speechTexts] as const);
  return new Map(pairs);
}

export function readSpeechTextsOfTask(database: DeviceDatabase, taskId: string): string[] {
  const isTask = eq(deviceTaskValues.id, taskId);
  const row = database
    .select({ speechTexts: deviceTaskValues.speechTexts })
    .from(deviceTaskValues)
    .where(isTask)
    .get();
  return row?.speechTexts ?? [];
}

function toMatchCondition(query: TaskListQuery, moment: TaskQueryMoment): SQL | undefined {
  const { view, search, areDoneAndCanceledShown } = query;
  const isFound = toSearchCondition(search);

  if (view === null) {
    const isInAllTasks = toAllTasksCondition(areDoneAndCanceledShown);
    return and(isInAllTasks, isUnarchived, isFound);
  }

  const isInView = toViewCondition(view.filter, moment);
  return and(isInView, isFound);
}

function countTasks(database: DeviceDatabase, condition: SQL | undefined): number {
  const tasks = count();
  const row = database.select({ tasks }).from(deviceTaskValues).where(condition).get();
  return row?.tasks ?? 0;
}

function readAllRows<Row>(pageSize: number, readRange: (range: TaskListRange) => Row[]): Row[] {
  const rows: Row[] = [];

  for (;;) {
    const page = readRange({ start: rows.length, end: rows.length + pageSize });
    rows.push(...page);

    if (page.length < pageSize) {
      return rows;
    }
  }
}
