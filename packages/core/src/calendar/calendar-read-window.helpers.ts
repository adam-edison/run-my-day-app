import { Temporal } from 'temporal-polyfill';

import type { CalendarReadWindow, CalendarReadWindowInput } from './calendar.domain';
import { isDaysAheadAllowed } from './calendar-read-ahead.helpers';

const HOURS_BACK = 48;

export function toCalendarReadWindow({
  now,
  timeZone,
  daysAhead,
}: CalendarReadWindowInput): CalendarReadWindow {
  if (!isDaysAheadAllowed(daysAhead)) {
    throw new Error('The number of days ahead must be a whole number from 2 to 90.');
  }

  const instant = Temporal.Instant.from(now);
  const zoned = instant.toZonedDateTimeISO(timeZone);
  const timeMin = instant.subtract({ hours: HOURS_BACK }).toString();
  const timeMax = zoned.add({ days: daysAhead }).toInstant().toString();
  return { timeMin, timeMax };
}

export function toCalendarDayWindow(date: string): CalendarReadWindow {
  const dayInUtc = Temporal.PlainDate.from(date).toZonedDateTime('UTC');
  const timeMin = dayInUtc.subtract({ days: 1 }).toInstant().toString();
  const timeMax = dayInUtc.add({ days: 3 }).toInstant().toString();
  return { timeMin, timeMax };
}
