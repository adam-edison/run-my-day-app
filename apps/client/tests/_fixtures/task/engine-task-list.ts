import {
  type DayAndTimeVersion,
  toDayAndTimeHistory,
  toUserDate,
} from '@run-my-day/core/day-and-time';
import type { Label } from '@run-my-day/core/label';
import { type SkippedTask, listTaskSkips, toSkippedTaskMap } from '@run-my-day/core/skipped-task';
import type { Task } from '@run-my-day/core/task';
import {
  type TaskListPage,
  type TaskListQuery,
  type TaskListRange,
  toShownTasks,
} from '@run-my-day/core/task-screen';
import {
  listPlayedTasks,
  toFittingLimit,
  toFittingTasks,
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
  skippedTasks: SkippedTask[];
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
  const startedTasks = toTasksWithinLimit(playedTasks, limit);
  const fittingTasks = limit === null ? viewTasks : toFittingTasks(startedTasks, limit);
  const parts = toLimitParts({ tasks: viewTasks, limit, withinCount: fittingTasks.length, moment });
  const { tooLong, within, after, notDue } = parts;
  const foundTooLong = tooLong.filter(task => foundIds.has(task.id));
  const matching = limit === null ? foundTasks : startedTasks;
  return {
    matchCount: matching.filter(task => foundIds.has(task.id)).length,
    tooLong: foundTooLong,
    within: within.filter(task => foundIds.has(task.id)),
    after: after.filter(task => foundIds.has(task.id)),
    notDue: notDue.filter(task => foundIds.has(task.id)),
    fittingLimit: foundTooLong.length === 0 ? null : toFittingLimit(foundTooLong),
    limitUse: limit === null ? null : toLimitUse(within, limit),
  };
}

export function toEngineTaskList(
  engineTasks: EngineTasks,
  query: TaskListQuery,
  { start, end }: TaskListRange
): TaskListPage {
  const input = toPickedInput(engineTasks, query);
  const listed = toListedTasks(engineTasks, query);
  const { matchCount, tooLong, within, after, notDue, fittingLimit, limitUse } = listed;
  const shownTasks = toShownTasks(engineTasks.tasks, query.areDoneAndCanceledShown);
  const views = query.countedViews.map(({ sorts = [], ...view }) => ({
    ...view,
    name: '',
    sorts,
  }));
  const choices = toTaskViewChoices(views, { ...input, tasks: engineTasks.tasks });
  const tasks = [...tooLong, ...within, ...after, ...notDue].slice(start, end);
  return {
    savedCount: engineTasks.tasks.length,
    allTasksCount: toUnarchivedTasks(shownTasks).length,
    queriedCount: input.tasks.length,
    matchCount,
    tooLongCount: tooLong.length,
    withinCount: within.length,
    afterLimitCount: after.length,
    notDueCount: notDue.length,
    viewCounts: Object.fromEntries(choices.map(({ id, count }) => [id, count])),
    fittingLimit,
    limitUse,
    tasks,
    skippedTasks: listSkippedOf(tasks, engineTasks.skippedTasks),
    dayAndTimeHistory: engineTasks.dayAndTimeHistory,
    today: toEngineMoment(engineTasks).today,
  };
}

function listSkippedOf(tasks: Task[], skippedTasks: SkippedTask[]): SkippedTask[] {
  const skippedById = toSkippedTaskMap(skippedTasks);
  const shownSkips = new Set(tasks.flatMap(task => listTaskSkips(task, skippedById)));
  return skippedTasks.filter(skip => shownSkips.has(skip));
}

function toEngineMoment({ dayAndTimeHistory, deviceTimeZone, now }: EngineTasks) {
  const history = toDayAndTimeHistory(dayAndTimeHistory, deviceTimeZone);
  return { history, now, today: toUserDate(history, now) };
}
