import {
  type DayAndTimeVersion,
  toDayAndTimeHistory,
  toUserDate,
} from '@run-my-day/core/day-and-time';
import type { Label } from '@run-my-day/core/label';
import type { Task } from '@run-my-day/core/task';
import {
  type TaskListPage,
  type TaskListQuery,
  type TaskListRange,
  toShownTasks,
} from '@run-my-day/core/task-screen';
import {
  listTooLongSteps,
  toLimitParts,
  toLimitUse,
  toTasksWithinLimit,
  toUnarchivedTasks,
} from '@run-my-day/core/task-view';
import {
  type PickedTasksInput,
  toPickedTasks,
  toTaskViewChoices,
} from '@run-my-day/core/task-view-picker';

export interface EngineTasks {
  tasks: Task[];
  dayAndTimeHistory: DayAndTimeVersion[];
  routineTaskIds: string[];
  labels: Label[];
  deviceTimeZone: string;
  now: string;
}

export function toPickedInput(engineTasks: EngineTasks, query: TaskListQuery) {
  const { view, search, areDoneAndCanceledShown } = query;
  const shownTasks = toShownTasks(engineTasks.tasks, areDoneAndCanceledShown);
  const tasks = view === null ? shownTasks : engineTasks.tasks;
  return { ...engineTasks, tasks, view, search } satisfies PickedTasksInput<Task>;
}

export function toListedTasks(engineTasks: EngineTasks, query: TaskListQuery) {
  const { view } = query;
  const limit = view?.limit ?? null;
  const input = toPickedInput(engineTasks, query);
  const unlimited = view === null ? null : { ...view, limit: null };
  const viewTasks = toPickedTasks({ ...input, view: unlimited, search: '' });
  const foundTasks = toPickedTasks({ ...input, view: unlimited });
  const foundIds = new Set(foundTasks.map(task => task.id));
  const withinCount = toTasksWithinLimit(viewTasks, limit).length;
  const { within, after } = toLimitParts({ tasks: viewTasks, limit, withinCount });
  return {
    within: within.filter(task => foundIds.has(task.id)),
    after: after.filter(task => foundIds.has(task.id)),
    tooLongSteps: foundTasks.flatMap(task => listTooLongSteps(task, limit)),
    limitUse: limit === null ? null : toLimitUse(viewTasks, limit),
  };
}

export function toEngineTaskList(
  engineTasks: EngineTasks,
  query: TaskListQuery,
  { start, end }: TaskListRange
): TaskListPage {
  const input = toPickedInput(engineTasks, query);
  const { within, after, tooLongSteps, limitUse } = toListedTasks(engineTasks, query);
  const shownTasks = toShownTasks(engineTasks.tasks, query.areDoneAndCanceledShown);
  const views = query.countedViews.map(({ sorts = [], ...view }) => ({
    ...view,
    name: '',
    sorts,
  }));
  const choices = toTaskViewChoices(views, { ...input, tasks: engineTasks.tasks });
  const { dayAndTimeHistory, deviceTimeZone, now } = engineTasks;
  return {
    savedCount: engineTasks.tasks.length,
    allTasksCount: toUnarchivedTasks(shownTasks).length,
    queriedCount: input.tasks.length,
    matchCount: within.length,
    afterLimitCount: after.length,
    viewCounts: Object.fromEntries(choices.map(({ id, count }) => [id, count])),
    tooLongSteps,
    limitUse,
    tasks: [...within, ...after].slice(start, end),
    dayAndTimeHistory,
    today: toUserDate(toDayAndTimeHistory(dayAndTimeHistory, deviceTimeZone), now),
  };
}
