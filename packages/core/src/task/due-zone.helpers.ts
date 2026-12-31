import { Temporal } from 'temporal-polyfill';

import { toClockText, toTimeZoneAt } from '../day-and-time/user-date.helpers';
import { toDueMoment } from './due-status.helpers';
import { isAfter } from './next-occurrence.helpers';
import type { CompletionMoment, Due } from './task.domain';

const possibleDayShifts = [-2, -1, 0, 1, 2];

export function toDueHere({ timeZone, ...due }: Due, moment: CompletionMoment): Due {
  if (due.time === null || timeZone === undefined) {
    return due;
  }

  const zoneHere = toTimeZoneAt(moment.history, moment.now);
  const instant = toDueMoment({ due: { ...due, timeZone }, ...moment }, due.time);
  const date = instant.toZonedDateTimeISO(zoneHere).toPlainDate().toString();
  return { ...due, date, time: toClockText(instant, zoneHere) };
}

export function toDueOnDay(due: Due, day: string, moment: CompletionMoment): Due {
  const start = Temporal.PlainDate.from(day);
  const dates = possibleDayShifts.map(days => start.add({ days }).toString());
  const date = dates.find(candidate => {
    const dueHere = toDueHere({ ...due, date: candidate }, moment);
    return !isAfter(day, dueHere.date);
  });
  return { ...due, date: date ?? day };
}
