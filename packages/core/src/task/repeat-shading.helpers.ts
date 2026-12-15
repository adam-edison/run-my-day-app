import { Temporal } from 'temporal-polyfill';

import type { DayOfTheWeek } from '../day-and-time/day-and-time.domain';
import { toCalendarWeeks } from './due-picker.helpers';
import { toNextOccurrence } from './next-occurrence.helpers';
import {
  type NextOccurrence,
  type Repeat,
  repeatSchema,
  type ShadedDatesInput,
} from './repeat.domain';
import { isRepeatComingDue } from './repeat-coming-due.helpers';
import { dueDateSchema } from './task.domain';

export function toShadedDates({
  repeat,
  dueDate,
  month,
  firstDayOfWeek,
}: ShadedDatesInput): string[] {
  const parsed = repeatSchema.safeParse(repeat);
  const isDueDate = dueDateSchema.safeParse(dueDate).success;

  if (!parsed.success || !isDueDate) {
    return [];
  }

  const due = { date: dueDate };

  if (!isRepeatComingDue({ due, repeat: parsed.data })) {
    return [];
  }

  const shownDates = toCalendarWeeks(month, firstDayOfWeek).flat();
  const firstDate = shownDates[0] ?? dueDate;
  const lastDate = shownDates.at(-1) ?? dueDate;
  const dates: string[] = [];
  let next = toFollowingOccurrence({ dueDate, repeat: parsed.data }, firstDayOfWeek);

  while (next.type === 'moved' && !isAfter(next.dueDate, lastDate)) {
    if (!isAfter(firstDate, next.dueDate)) {
      dates.push(next.dueDate);
    }

    next = toFollowingOccurrence(next, firstDayOfWeek);
  }

  return dates;
}

function toFollowingOccurrence(
  { dueDate, repeat }: { dueDate: string; repeat: Repeat },
  firstDayOfWeek: DayOfTheWeek
): NextOccurrence {
  return toNextOccurrence({ repeat, dueDate, today: dueDate, firstDayOfWeek });
}

function isAfter(date: string, other: string): boolean {
  return Temporal.PlainDate.compare(date, other) > 0;
}
