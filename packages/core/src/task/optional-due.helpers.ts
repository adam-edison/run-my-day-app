import type { DayOfTheWeek } from '../day-and-time/day-and-time.domain';
import { toFirstDayOfWeekAt, toUserDate } from '../day-and-time/user-date.helpers';
import { toDueHere, toDueOnDay } from './due-zone.helpers';
import { isAfter, toNextOccurrence } from './next-occurrence.helpers';
import type { Repeat } from './repeat.domain';
import { isLockedStatus } from './task-lock.helpers';
import { toFreshSteps } from './task-progress.helpers';
import type { CompletionMoment, Due, Task } from './task.domain';

export function toCurrentTask(task: Task, moment: CompletionMoment): Task {
  const { due, status, repeat } = task;

  if (due === null || !due.isOptional || isLockedStatus(status)) {
    return task;
  }

  const today = toUserDate(moment.history, moment.now);

  if (!isAfter(today, toDueHere(due, moment).date)) {
    return task;
  }

  const dueToday = toDueOnDay(due, today, moment);

  if (repeat === null || repeat.type === 'completionDate') {
    return { ...task, due: dueToday };
  }

  const firstDayOfWeek = toFirstDayOfWeekAt(moment.history, moment.now);
  return toCaughtUpTask(task, { due, repeat, today: dueToday.date, firstDayOfWeek });
}

export function toUncountedRepeat(repeat: Repeat): Repeat {
  if (repeat.type === 'specificDates' || repeat.ends.type !== 'afterCount') {
    return repeat;
  }

  return { ...repeat, ends: { type: 'never' } };
}

function toCaughtUpTask(
  task: Task,
  input: { due: Due; repeat: Repeat; today: string; firstDayOfWeek: DayOfTheWeek }
): Task {
  const { due, today, firstDayOfWeek } = input;
  const repeat = toUncountedRepeat(input.repeat);
  let dueDate = due.date;
  let isEnded = false;

  while (!isEnded && isAfter(today, dueDate)) {
    const next = toNextOccurrence({ repeat, dueDate, today: dueDate, firstDayOfWeek });
    isEnded = next.type === 'ended';
    dueDate = next.type === 'moved' ? next.dueDate : dueDate;
  }

  const steps = dueDate === due.date ? task.steps : toFreshSteps(task.steps);
  const freshStatus = task.status === 'started' ? 'ready' : task.status;
  const status = isEnded ? 'canceled' : freshStatus;
  return { ...task, status, steps, due: { ...due, date: dueDate } };
}
