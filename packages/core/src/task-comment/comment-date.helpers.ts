import type { DayAndTimeHistory } from '../day-and-time/day-and-time.domain';
import { toCalendarDate } from '../day-and-time/user-date.helpers';
import { toMonthDayText } from '../task/due-text.helpers';

export function toCommentDateText(
  history: DayAndTimeHistory,
  createdAt: string,
  today: string
): string {
  const date = toCalendarDate(history, createdAt);
  return toMonthDayText(date, today);
}
