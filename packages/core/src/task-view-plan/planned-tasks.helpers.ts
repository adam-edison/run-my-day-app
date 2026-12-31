import { toDueOnDay } from '../task/due-zone.helpers';
import { toOccurrenceDates } from '../task/occurrence-dates.helpers';
import { isLockedStatus } from '../task/task-lock.helpers';
import type { Task } from '../task/task.domain';
import { toTasksWithinLimit } from '../task-view/task-view-limit.helpers';
import { toDueDay } from '../task-view/task-view-properties.helpers';
import type { TaskView, TaskViewContext } from '../task-view/task-view.domain';
import { toMatchingTasks, toSortedTasks } from '../task-view/task-view-tasks.helpers';
import { toShiftedDay } from './plan-dates.helpers';
import { toContextOnDay } from './plan-moment.helpers';
import type {
  DayTasks,
  DueDayReader,
  PlanMoment,
  PlannedTask,
  PlanRange,
  PlanSource,
  TaskViewPlanInput,
} from './task-view-plan.domain';

const mostDaysBetweenZones = 2;

export function toPlannedTasks(
  { view, tasks }: Pick<TaskViewPlanInput, 'view' | 'tasks'>,
  moment: PlanMoment,
  { firstDay, lastDay }: PlanRange
): PlannedTask[] {
  const lastDate = toShiftedDay(lastDay, mostDaysBetweenZones);
  const readDueDay = createDueDayReader(moment);
  const planned = tasks
    .flatMap(task => toOccurrences(task, { ...moment, lastDate }, readDueDay))
    .filter(({ day }) => day >= firstDay && day <= lastDay);
  const tasksByDay = toTasksByKey(planned, ({ day }) => day);
  const undated = listUndatedTasks(tasks);
  return [...tasksByDay.keys()].sort().flatMap(day => {
    const context = toContextOnDay(moment, day);
    const dayTasks = tasksByDay.get(day) ?? [];
    const reached = toReachedTasks(view, { dayTasks, undated }, context);
    return reached.map(task => ({ day, task }));
  });
}

export function toTasksWithoutDay(
  { view, tasks }: Pick<TaskViewPlanInput, 'view' | 'tasks'>,
  moment: PlanMoment
): Task[] {
  const undated = listUndatedTasks(tasks);
  const matching = toMatchingTasks(view.filter, undated, moment);
  return toSortedTasks(view, matching, moment);
}

export function toTasksOnDay(
  { view, moment, plannedTasks }: Pick<PlanSource, 'view' | 'moment' | 'plannedTasks'>,
  wantedDay: string
): Task[] {
  const dayTasks = plannedTasks.filter(({ day }) => day === wantedDay).map(({ task }) => task);
  const context = toContextOnDay(moment, wantedDay);
  return toSortedTasks(view, dayTasks, context);
}

export function toTasksByKey(
  plannedTasks: PlannedTask[],
  toKey: (planned: PlannedTask) => string
): Map<string, Task[]> {
  const tasksByKey = new Map<string, Task[]>();

  for (const planned of plannedTasks) {
    const key = toKey(planned);
    const tasks = tasksByKey.get(key) ?? [];
    tasks.push(planned.task);
    tasksByKey.set(key, tasks);
  }

  return tasksByKey;
}

function listUndatedTasks(tasks: Task[]): Task[] {
  return tasks.filter(task => task.due === null && !isLockedStatus(task.status));
}

function toReachedTasks(
  view: TaskView,
  { dayTasks, undated }: DayTasks,
  context: TaskViewContext
): Task[] {
  const matching = toMatchingTasks(view.filter, dayTasks, context);

  if (view.limit === null) {
    return matching;
  }

  const undatedMatching = toMatchingTasks(view.filter, undated, context);
  const sorted = toSortedTasks(view, [...matching, ...undatedMatching], context);
  const within = toTasksWithinLimit(sorted, view.limit);
  return within.filter(task => task.due !== null);
}

function toOccurrences(
  task: Task,
  { lastDate, ...moment }: PlanMoment & { lastDate: string },
  readDueDay: DueDayReader
): PlannedTask[] {
  const { due, repeat, status } = task;
  const { today, firstDayOfWeek } = moment;

  if (due === null || isLockedStatus(status)) {
    return [];
  }

  const [, ...laterDates] = toOccurrenceDates({
    dueDate: due.date,
    repeat,
    today,
    lastDate,
    firstDayOfWeek,
    toDay: date => readDueDay({ ...due, date }),
    toDueDate: day => toDueOnDay(due, day, moment).date,
  });
  const dueDay = readDueDay(due);
  const firstDay = dueDay < today ? today : dueDay;
  const laterTasks = laterDates.map(date => {
    const laterDue = { ...due, date };
    const day = readDueDay(laterDue);
    return { day, task: { ...task, status: 'ready' as const, due: laterDue } };
  });
  return [{ day: firstDay, task }, ...laterTasks.filter(({ day }) => day > firstDay)];
}

function createDueDayReader(moment: PlanMoment): DueDayReader {
  const days = new Map<string, string>();
  return due => {
    const key = `${due.date} ${due.time} ${due.timeZone}`;
    const day = days.get(key) ?? toDueDay(due, moment);
    days.set(key, day);
    return day;
  };
}
