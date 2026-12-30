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
import { listTooLongSteps, toUnarchivedTasks } from '@run-my-day/core/task-view';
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

export function toEngineTaskList(
  engineTasks: EngineTasks,
  query: TaskListQuery,
  { start, end }: TaskListRange
): TaskListPage {
  const input = toPickedInput(engineTasks, query);
  const picked = toPickedTasks(input);
  const shownTasks = toShownTasks(engineTasks.tasks, query.areDoneAndCanceledShown);
  const views = query.countedViews.map(({ sorts = [], ...view }) => ({
    ...view,
    name: '',
    sorts,
  }));
  const choices = toTaskViewChoices(views, { ...input, tasks: engineTasks.tasks });
  const limit = query.view?.limit ?? null;
  const unlimited = query.view === null ? null : { ...query.view, limit: null };
  const viewTasks = toPickedTasks({ ...input, view: unlimited, search: '' });
  const [tooLongStep = null] = viewTasks.slice(0, 1).flatMap(task => listTooLongSteps(task, limit));
  const { dayAndTimeHistory, deviceTimeZone, now } = engineTasks;
  return {
    savedCount: engineTasks.tasks.length,
    allTasksCount: toUnarchivedTasks(shownTasks).length,
    queriedCount: input.tasks.length,
    matchCount: picked.length,
    viewCounts: Object.fromEntries(choices.map(({ id, count }) => [id, count])),
    tooLongStep,
    tasks: picked.slice(start, end),
    dayAndTimeHistory,
    today: toUserDate(toDayAndTimeHistory(dayAndTimeHistory, deviceTimeZone), now),
  };
}
