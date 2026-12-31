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
  listPlayedTasks,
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
  const today = toEngineDate(engineTasks);
  const playedTasks = listPlayedTasks(viewTasks, today);
  const withinCount = toTasksWithinLimit(playedTasks, limit).length;
  const parts = toLimitParts({ tasks: viewTasks, limit, withinCount, today });
  const { within, after, otherDays } = parts;
  return {
    within: within.filter(task => foundIds.has(task.id)),
    after: after.filter(task => foundIds.has(task.id)),
    otherDays: otherDays.filter(task => foundIds.has(task.id)),
    tooLongSteps: foundTasks.flatMap(task => listTooLongSteps(task, limit)),
    limitUse: limit === null ? null : toLimitUse(playedTasks, limit),
  };
}

export function toEngineTaskList(
  engineTasks: EngineTasks,
  query: TaskListQuery,
  { start, end }: TaskListRange
): TaskListPage {
  const input = toPickedInput(engineTasks, query);
  const listed = toListedTasks(engineTasks, query);
  const { within, after, otherDays, tooLongSteps, limitUse } = listed;
  const shownTasks = toShownTasks(engineTasks.tasks, query.areDoneAndCanceledShown);
  const views = query.countedViews.map(({ sorts = [], ...view }) => ({
    ...view,
    name: '',
    sorts,
  }));
  const choices = toTaskViewChoices(views, { ...input, tasks: engineTasks.tasks });
  return {
    savedCount: engineTasks.tasks.length,
    allTasksCount: toUnarchivedTasks(shownTasks).length,
    queriedCount: input.tasks.length,
    matchCount: within.length,
    afterLimitCount: after.length,
    otherDaysCount: otherDays.length,
    viewCounts: Object.fromEntries(choices.map(({ id, count }) => [id, count])),
    tooLongSteps,
    limitUse,
    tasks: [...within, ...after, ...otherDays].slice(start, end),
    dayAndTimeHistory: engineTasks.dayAndTimeHistory,
    today: toEngineDate(engineTasks),
  };
}

function toEngineDate({ dayAndTimeHistory, deviceTimeZone, now }: EngineTasks): string {
  return toUserDate(toDayAndTimeHistory(dayAndTimeHistory, deviceTimeZone), now);
}
