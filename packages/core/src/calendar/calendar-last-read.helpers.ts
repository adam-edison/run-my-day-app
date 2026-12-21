import { Temporal } from 'temporal-polyfill';

import { toCalendarDate, toClockText, toTimeZoneAt } from '../day-and-time/user-date.helpers';
import { toMonthDayText } from '../task/due-text.helpers';
import type { CalendarLastReadTextInput } from './calendar.domain';

export function toCalendarLastReadText({
  lastReadAt,
  history,
  now,
}: CalendarLastReadTextInput): string {
  if (lastReadAt === null) {
    return 'Not read yet';
  }

  const instant = Temporal.Instant.from(lastReadAt);
  const timeZone = toTimeZoneAt(history, lastReadAt);
  const time = toClockText(instant, timeZone);
  const readDate = toCalendarDate(history, lastReadAt);
  const today = toCalendarDate(history, now);

  if (readDate === today) {
    return `Last read at ${time}`;
  }

  const dateText = toMonthDayText(readDate, today);
  return `Last read ${dateText} at ${time}`;
}
