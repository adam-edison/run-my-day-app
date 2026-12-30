import { toRoutineMembers, toRoutineTaskIds } from '@run-my-day/core/routine';
import type { Task } from '@run-my-day/core/task';
import type { TaskListQuery, TaskListRange } from '@run-my-day/core/task-screen';
import {
  listTooLongSteps,
  type TaskViewLimit,
  toLimitedTasks,
  toLimitSeconds,
  type TooLongStep,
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
  RoutineTaskRead,
  ShownView,
  TaskListMoment,
  TaskQueryMoment,
  ViewTasksRead,
} from './device-task-list.domain';
import {
  toIdListCondition,
  toLongStepCondition,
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

export function toShownCondition(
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

  const taskIds = readIdsWithinLimit(limit, range =>
    readViewTasks(database, { view, moment, range, extraCondition: undefined })
  );
  const isWithinLimit = toIdListCondition(taskIds);
  return and(isInView, isWithinLimit);
}

export function readTooLongSteps(
  database: DeviceDatabase,
  { view, search }: Pick<TaskListQuery, 'view' | 'search'>,
  moment: TaskListMoment
): TooLongStep[] {
  const limit = view?.limit ?? null;

  if (view === null || limit?.unit !== 'minutes') {
    return [];
  }

  const isFound = toSearchCondition(search);
  const limitSeconds = toLimitSeconds(limit);
  const hasLongStep = toLongStepCondition(limitSeconds);
  const extraCondition = and(isFound, hasLongStep);
  const tasks = readAllRows(LIMIT_PAGE_SIZE, range =>
    readViewTasks(database, { view, moment, range, extraCondition })
  );
  return tasks.flatMap(task => listTooLongSteps(task, limit));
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

function readIdsWithinLimit(
  limit: TaskViewLimit,
  readRange: (range: TaskListRange) => Task[]
): string[] {
  const tasks: Task[] = [];

  for (;;) {
    const page = readRange({ start: tasks.length, end: tasks.length + LIMIT_PAGE_SIZE });
    tasks.push(...page);
    const { tasks: shownTasks, isReached } = toLimitedTasks(tasks, limit);

    if (page.length < LIMIT_PAGE_SIZE || isReached) {
      return shownTasks.map(task => task.id);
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
