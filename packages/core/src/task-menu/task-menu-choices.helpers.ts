import { toUserDate } from '../day-and-time/user-date.helpers';
import { toShortcutDate } from '../task/due-picker.helpers';
import { toNextDate } from '../task/next-date.helpers';
import { isEndOnOrAfterDue, isRepeatComingDue } from '../task/repeat-coming-due.helpers';
import { isLockedStatus } from '../task/task-lock.helpers';
import type { CompletionMoment, Task } from '../task/task.domain';
import { type TaskMenuChoices, type TaskMenuDate, taskMenuShortcuts } from './task-menu.domain';

export function toTaskMenuChoices(
  task: Pick<Task, 'status' | 'due' | 'repeat'>,
  moment: CompletionMoment
): TaskMenuChoices {
  if (isLockedStatus(task.status)) {
    return { canChangeDue: false, dates: [], hasNextDate: false, canRemoveDate: false };
  }

  const today = toUserDate(moment.history, moment.now);
  return {
    canChangeDue: true,
    dates: toMenuDates(task, today),
    hasNextDate: toNextDate(task, moment).type === 'found',
    canRemoveDate: task.due !== null,
  };
}

function toMenuDates({ due, repeat }: Pick<Task, 'due' | 'repeat'>, today: string): TaskMenuDate[] {
  const kept = due ?? { time: null, isOptional: false };
  const dates = taskMenuShortcuts.map(shortcut => {
    const date = toShortcutDate(shortcut, today);
    return { shortcut, due: { ...kept, date } };
  });
  return dates.filter(choice => {
    const schedule = { due: choice.due, repeat };
    return isRepeatComingDue(schedule) && isEndOnOrAfterDue(schedule);
  });
}
