import { Temporal } from 'temporal-polyfill';

import { toDayText } from '../task/due-text.helpers';

export function toCommentDateText(createdAt: string, now: string, timeZone: string): string {
  const date = toCalendarDate(createdAt, timeZone);
  const today = toCalendarDate(now, timeZone);
  return toDayText(date, today);
}

function toCalendarDate(moment: string, timeZone: string): string {
  const instant = Temporal.Instant.from(moment);
  const zoned = instant.toZonedDateTimeISO(timeZone);
  return zoned.toPlainDate().toString();
}
