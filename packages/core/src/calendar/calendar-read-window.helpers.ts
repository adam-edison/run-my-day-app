import { Temporal } from 'temporal-polyfill';

import type { CalendarReadWindow, CalendarReadWindowInput } from './calendar.domain';

const MIN_DAYS_AHEAD = 2;
const MAX_DAYS_AHEAD = 90;
const HOURS_BACK = 48;

export function toCalendarReadWindow({
  now,
  timeZone,
  daysAhead = MIN_DAYS_AHEAD,
}: CalendarReadWindowInput): CalendarReadWindow {
  if (!isAllowedDaysAhead(daysAhead)) {
    throw new Error('The number of days ahead must be a whole number from 2 to 90.');
  }

  const instant = Temporal.Instant.from(now);
  const zoned = instant.toZonedDateTimeISO(timeZone);
  const timeMin = instant.subtract({ hours: HOURS_BACK }).toString();
  const timeMax = zoned.add({ days: daysAhead }).toInstant().toString();
  return { timeMin, timeMax };
}

function isAllowedDaysAhead(daysAhead: number): boolean {
  return Number.isInteger(daysAhead) && daysAhead >= MIN_DAYS_AHEAD && daysAhead <= MAX_DAYS_AHEAD;
}
