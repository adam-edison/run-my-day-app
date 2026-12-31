import type {
  TaskListCounts,
  TaskListQuery,
  TaskListRange,
  TaskTitle,
} from '@run-my-day/core/task-screen';
import type { ManualOrderRequest, PlacedTask, TaskView } from '@run-my-day/core/task-view';
import { and, asc, count, inArray, not, type SQL, sql } from 'drizzle-orm';

import type { DeviceDatabase } from './device-data.domain';
import { deviceTask, deviceTaskValues } from './device-data.schema';
import { isSameTask, readAllRows, readPlacedRows } from './device-placed-tasks.helpers';
import type { LimitedView, TaskListMoment, TaskPageRead } from './device-task-list.domain';
import {
  isUnarchived,
  toAllTasksCondition,
  toIdListCondition,
  toNotDueCondition,
  toSearchCondition,
  toViewCondition,
} from './device-task-query.helpers';
import {
  listLimitedViews,
  toQueryMoment,
  toWithinLimitCondition,
} from './device-view-tasks.helpers';

const PLACE_PAGE_SIZE = 1000;
const TITLE_PAGE_SIZE = 100;
const SPEECH_PAGE_SIZE = 200;

export function readPlacedTasks(
  database: DeviceDatabase,
  query: TaskListQuery,
  moment: TaskListMoment
): PlacedTask[] {
  const limitedViews = listLimitedViews(database, query, moment);
  return readAllRows(PLACE_PAGE_SIZE, range =>
    readPlacedTaskRange(database, { query, moment, limitedViews }, range)
  );
}

export function readPlacedTaskRange(
  database: DeviceDatabase,
  { query, moment, limitedViews }: TaskPageRead,
  range: TaskListRange
): PlacedTask[] {
  const { view } = query;
  const queryMoment = toQueryMoment(moment, view?.id ?? null);
  const isMatch = toMatchCondition(query, moment);
  const [limited] = limitedViews;

  if (limited === undefined) {
    return readPlacedRows(database, { view, moment: queryMoment, condition: isMatch, range });
  }

  const parts = {
    leadingIds: [limited.tooLongIds, limited.withinIds],
    isLast: toLaterPartCondition(limited, moment),
  };
  return readPlacedRows(database, { view, moment: queryMoment, condition: isMatch, range, parts });
}

export function readTaskListCounts(
  database: DeviceDatabase,
  { query, moment, limitedViews }: TaskPageRead
): TaskListCounts {
  const isInAllTasks = toAllTasksCondition(query.areDoneAndCanceledShown);
  const isListed = and(isInAllTasks, isUnarchived);
  const savedCount = countTasks(database, undefined);
  const viewPairs = query.countedViews.map(({ sorts = [], ...view }) => {
    const isWithin = toWithinLimitCondition(database, { ...view, sorts }, moment);
    return [view.id, countTasks(database, isWithin)] as const;
  });
  return {
    savedCount,
    allTasksCount: countTasks(database, isListed),
    queriedCount: query.view === null ? countTasks(database, isInAllTasks) : savedCount,
    viewCounts: Object.fromEntries(viewPairs),
    ...readLimitCounts(database, { query, moment, limitedViews }),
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

function readLimitCounts(
  database: DeviceDatabase,
  { query, moment, limitedViews }: TaskPageRead
): Omit<TaskListCounts, 'savedCount' | 'allTasksCount' | 'queriedCount' | 'viewCounts'> {
  const isMatch = toMatchCondition(query, moment);
  const foundCount = countTasks(database, isMatch);
  const [limited] = limitedViews;

  if (limited === undefined) {
    return {
      matchCount: foundCount,
      tooLongCount: 0,
      withinCount: foundCount,
      afterLimitCount: 0,
      notDueCount: 0,
      fittingLimit: null,
      limitUse: null,
    };
  }

  const { playedIds, withinIds, tooLongIds, fittingLimit, limitUse } = limited;
  const isPlayed = toIdListCondition(playedIds);
  const isWithin = toIdListCondition(withinIds);
  const isTooLong = toIdListCondition(tooLongIds);
  const isInLaterPart = toLaterPartCondition(limited, moment);
  const [matchCount = 0, withinCount = 0, tooLongCount = 0, notDueCount = 0] = [
    isPlayed,
    isWithin,
    isTooLong,
    isInLaterPart,
  ].map(isInPart => {
    const isFoundInPart = and(isMatch, isInPart);
    return countTasks(database, isFoundInPart);
  });
  const afterLimitCount = foundCount - withinCount - tooLongCount - notDueCount;
  return {
    matchCount,
    tooLongCount,
    withinCount,
    afterLimitCount,
    notDueCount,
    fittingLimit,
    limitUse,
  };
}

function toLaterPartCondition({ tooLongIds }: LimitedView, { today }: TaskListMoment): SQL {
  const isLater = toNotDueCondition(today);
  const isTooLong = toIdListCondition(tooLongIds);
  return sql`(${isLater} and not ${isTooLong})`;
}

function toMatchCondition(query: TaskListQuery, moment: TaskListMoment): SQL | undefined {
  const { view, search, areDoneAndCanceledShown } = query;
  const isFound = toSearchCondition(search);

  if (view === null) {
    const isInAllTasks = toAllTasksCondition(areDoneAndCanceledShown);
    return and(isInAllTasks, isUnarchived, isFound);
  }

  const queryMoment = toQueryMoment(moment, view.id ?? null);
  const isInView = toViewCondition(view.filter, queryMoment);
  return and(isInView, isFound);
}

function countTasks(database: DeviceDatabase, condition: SQL | undefined): number {
  const tasks = count();
  const row = database.select({ tasks }).from(deviceTaskValues).where(condition).get();
  return row?.tasks ?? 0;
}
