import { toFirstDayOfWeekAt, toUserDate } from '../day-and-time/user-date.helpers';
import { toDueOnDay } from './due-zone.helpers';
import {
  toDateAfterCompletion,
  toEndedOccurrence,
  toNextOccurrence,
} from './next-occurrence.helpers';
import type { NextOccurrence, Repeat } from './repeat.domain';
import type { CompletionMoment, Due } from './task.domain';

export function toNextDue(due: Due, repeat: Repeat, moment: CompletionMoment): NextOccurrence {
  const { history, now } = moment;
  const today = toUserDate(history, now);

  if (repeat.type === 'completionDate') {
    const nextDay = toDateAfterCompletion(repeat, today);
    const nextDue = toDueOnDay(due, nextDay, moment);
    return toEndedOccurrence(repeat, repeat.ends, nextDue.date);
  }

  return toNextOccurrence({
    repeat,
    dueDate: due.date,
    today: toDueOnDay(due, today, moment).date,
    firstDayOfWeek: toFirstDayOfWeekAt(history, now),
  });
}
