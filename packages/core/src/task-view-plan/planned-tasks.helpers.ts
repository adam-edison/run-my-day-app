import { toDueOnDay } from '../task/due-zone.helpers';
import { toOccurrenceDates } from '../task/occurrence-dates.helpers';
import { isLockedStatus } from '../task/task-lock.helpers';
import type { Task } from '../task/task.domain';
import { toDueDay } from '../task-view/task-view-properties.helpers';
import { toMatchingTasks, toSortedTasks } from '../task-view/task-view-tasks.helpers';
import { toShiftedDay } from './plan-dates.helpers';
import { toContextOnDay } from './plan-moment.helpers';
import type {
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
  return [...tasksByDay.keys()].sort().flatMap(day => {
    const context = toContextOnDay(moment, day);
    const matching = toMatchingTasks(view.filter, tasksByDay.get(day) ?? [], context);
    return matching.map(task => ({ day, task }));
  });
}

export function toTasksWithoutDay(
  { view, tasks }: Pick<TaskViewPlanInput, 'view' | 'tasks'>,
  moment: PlanMoment
): Task[] {
  const undated = tasks.filter(task => task.due === null && !isLockedStatus(task.status));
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
