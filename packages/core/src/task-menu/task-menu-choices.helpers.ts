import { isSameValue } from '../change/item-changes.helpers';
import { toUserDate } from '../day-and-time/user-date.helpers';
import { toShortcutDate } from '../task/due-picker.helpers';
import { toDueOnDay } from '../task/due-zone.helpers';
import { toNextDate } from '../task/next-date.helpers';
import { isEndOnOrAfterDue, isRepeatComingDue } from '../task/repeat-coming-due.helpers';
import { isLockedStatus } from '../task/task-lock.helpers';
import type { UpdateTaskRequest } from '../task/task-request.domain';
import type { CompletionMoment, Task } from '../task/task.domain';
import {
  type TaskMenuChange,
  type TaskMenuChoices,
  type TaskMenuDate,
  taskMenuShortcuts,
} from './task-menu.domain';

export function toTaskMenuChoices(
  task: Pick<Task, 'status' | 'due' | 'repeat'>,
  moment: CompletionMoment
): TaskMenuChoices {
  if (isLockedStatus(task.status)) {
    return { canChangeDue: false, dates: [], hasNextDate: false, canRemoveDate: false };
  }

  return {
    canChangeDue: true,
    dates: toMenuDates(task, moment),
    hasNextDate: toNextDate(task, moment).type === 'found',
    canRemoveDate: task.due !== null,
  };
}

export function toPickedDateChange(
  task: Pick<Task, 'repeat'>,
  { due, repeat }: Pick<UpdateTaskRequest, 'due' | 'repeat'>
): TaskMenuChange {
  const fields = isSameValue(task.repeat, repeat) ? { due } : { due, repeat };
  return { type: 'save', fields };
}

function toMenuDates(
  { due, repeat }: Pick<Task, 'due' | 'repeat'>,
  moment: CompletionMoment
): TaskMenuDate[] {
  const today = toUserDate(moment.history, moment.now);
  const kept = due ?? { date: today, time: null, isOptional: false };
  const dates = taskMenuShortcuts.map(shortcut => {
    const date = toShortcutDate(shortcut, today);
    return { shortcut, due: toDueOnDay(kept, date, moment) };
  });
  return dates.filter(choice => {
    const schedule = { due: choice.due, repeat };
    return isRepeatComingDue(schedule) && isEndOnOrAfterDue(schedule);
  });
}
