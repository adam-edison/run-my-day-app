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
  const moment = toEngineMoment(engineTasks);
  const playedTasks = listPlayedTasks(viewTasks, moment);
  const withinCount = toTasksWithinLimit(playedTasks, limit).length;
  const parts = toLimitParts({ tasks: viewTasks, limit, withinCount, moment });
  const { within, after, notDue } = parts;
  return {
    within: within.filter(task => foundIds.has(task.id)),
    after: after.filter(task => foundIds.has(task.id)),
    notDue: notDue.filter(task => foundIds.has(task.id)),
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
  const { within, after, notDue, tooLongSteps, limitUse } = listed;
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
    notDueCount: notDue.length,
    viewCounts: Object.fromEntries(choices.map(({ id, count }) => [id, count])),
    tooLongSteps,
    limitUse,
    tasks: [...within, ...after, ...notDue].slice(start, end),
    dayAndTimeHistory: engineTasks.dayAndTimeHistory,
    today: toEngineMoment(engineTasks).today,
  };
}

function toEngineMoment({ dayAndTimeHistory, deviceTimeZone, now }: EngineTasks) {
  const history = toDayAndTimeHistory(dayAndTimeHistory, deviceTimeZone);
  return { history, now, today: toUserDate(history, now) };
}
