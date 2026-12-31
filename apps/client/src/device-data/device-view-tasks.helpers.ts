import { toRoutineMembers, toRoutineTaskIds } from '@run-my-day/core/routine';
import type { Task } from '@run-my-day/core/task';
import type { TaskListQuery, TaskListRange } from '@run-my-day/core/task-screen';
import {
  isTooLongTask,
  listTooLongSteps,
  type TaskViewLimit,
  toLimitedTasks,
  toLimitSeconds,
  toLimitUse,
} from '@run-my-day/core/task-view';
import { and, type SQL } from 'drizzle-orm';

import type { DeviceDatabase } from './device-data.domain';
import { deviceTaskValues } from './device-data.schema';
import { readAllRows, readPlacedRows } from './device-placed-tasks.helpers';
import {
  readRoutineRows,
  readTasksById,
  readTaskViewRows,
  toCurrentDeviceTask,
} from './device-store-rows.helpers';
import type {
  LimitedView,
  LongTasksRead,
  RoutineTaskRead,
  ShownView,
  TaskListMoment,
  TaskQueryMoment,
  TasksWithinLimit,
  ViewTasksRead,
} from './device-task-list.domain';
import {
  toIdListCondition,
  toLongStepCondition,
  toPlayedOnCondition,
  toSearchCondition,
  toViewCondition,
} from './device-task-query.helpers';

const LIMIT_PAGE_SIZE = 100;

export function createRoutineTaskRead(
  database: DeviceDatabase,
  { today, labels }: Pick<TaskListMoment, 'today' | 'labels'>
): RoutineTaskRead {
  const knownIds = new Map<string | null, string[]>();

  return askingViewId => {
    const known = knownIds.get(askingViewId);

    if (known !== undefined) {
      return known;
    }

    const routines = readRoutineRows(database).map(row => row.routine);
    const views = readTaskViewRows(database).map(row => row.taskView);
    const members = toRoutineMembers(routines, views);
    const reachedIds = toRoutineTaskIds(
      members,
      ({ filter }, routineTaskIds) => {
        const queryMoment = { today, labels, readRoutineTaskIds: () => [...routineTaskIds] };
        const isInView = toViewCondition(filter, queryMoment);
        return readMatchingIds(database, isInView);
      },
      askingViewId
    );
    const taskIds = [...reachedIds];
    knownIds.set(askingViewId, taskIds);
    return taskIds;
  };
}

export function toQueryMoment(
  { today, labels, readRoutineTaskIds }: TaskListMoment,
  viewId: string | null
): TaskQueryMoment {
  return { today, labels, readRoutineTaskIds: () => readRoutineTaskIds(viewId) };
}

export function toWithinLimitCondition(
  database: DeviceDatabase,
  view: ShownView,
  moment: TaskListMoment
): SQL | undefined {
  const queryMoment = toQueryMoment(moment, view.id ?? null);
  const isInView = toViewCondition(view.filter, queryMoment);
  const { limit = null } = view;

  if (limit === null) {
    return isInView;
  }

  const isPlayed = toPlayedOnCondition(moment.today);
  const { ids } = readTasksWithinLimit(limit, range =>
    readViewTasks(database, { view, moment, range, extraCondition: isPlayed })
  );
  const isWithinLimit = toIdListCondition(ids);
  return and(isInView, isWithinLimit);
}

export function listLimitedViews(
  database: DeviceDatabase,
  { view, search }: Pick<TaskListQuery, 'view' | 'search'>,
  moment: TaskListMoment
): LimitedView[] {
  const limit = view?.limit ?? null;

  if (view === null || limit === null) {
    return [];
  }

  const isPlayed = toPlayedOnCondition(moment.today);
  const { ids, use } = readTasksWithinLimit(limit, range =>
    readViewTasks(database, { view, moment, range, extraCondition: isPlayed })
  );
  const longTasks = readLongTasks(database, { view, limit, search }, moment);
  const tooLongTasks = longTasks.filter(task => isTooLongTask(task, limit));
  return [
    {
      withinIds: ids,
      tooLongTaskIds: tooLongTasks.map(task => task.id),
      tooLongSteps: longTasks.flatMap(task => listTooLongSteps(task, limit)),
      limitUse: use,
    },
  ];
}

function readLongTasks(
  database: DeviceDatabase,
  { view, limit, search }: LongTasksRead,
  moment: TaskListMoment
): Task[] {
  if (limit.unit !== 'minutes') {
    return [];
  }

  const isFound = toSearchCondition(search);
  const limitSeconds = toLimitSeconds(limit);
  const hasLongStep = toLongStepCondition(limitSeconds);
  const extraCondition = and(isFound, hasLongStep);
  return readAllRows(LIMIT_PAGE_SIZE, range =>
    readViewTasks(database, { view, moment, range, extraCondition })
  );
}

function readViewTasks(
  database: DeviceDatabase,
  { view, moment, range, extraCondition }: ViewTasksRead
): Task[] {
  const queryMoment = toQueryMoment(moment, view.id ?? null);
  const isInView = toViewCondition(view.filter, queryMoment);
  const condition = and(isInView, extraCondition);
  const rows = readPlacedRows(database, { view, moment: queryMoment, condition, range });
  const ids = rows.map(row => row.id);
  const tasks = readTasksById(database, ids);
  return tasks.map(task => toCurrentDeviceTask(task, moment));
}

function readTasksWithinLimit(
  limit: TaskViewLimit,
  readRange: (range: TaskListRange) => Task[]
): TasksWithinLimit {
  const tasks: Task[] = [];

  for (;;) {
    const page = readRange({ start: tasks.length, end: tasks.length + LIMIT_PAGE_SIZE });
    tasks.push(...page);
    const { tasks: withinTasks, isReached } = toLimitedTasks(tasks, limit);

    if (page.length < LIMIT_PAGE_SIZE || isReached) {
      return { ids: withinTasks.map(task => task.id), use: toLimitUse(tasks, limit) };
    }
  }
}

function readMatchingIds(database: DeviceDatabase, condition: SQL): string[] {
  const rows = database
    .select({ id: deviceTaskValues.id })
    .from(deviceTaskValues)
    .where(condition)
    .all();
  return rows.map(row => row.id);
}
