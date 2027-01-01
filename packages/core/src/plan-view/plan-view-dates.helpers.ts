import { Temporal } from 'temporal-polyfill';

import { toCalendarReadWindow } from '../calendar/calendar-read-window.helpers';
import type { CalendarEventsRead } from '../calendar/calendar.domain';
import {
  toCalendarDate,
  toFirstDayOfWeekAt,
  toTimeZoneAt,
  toUserDate,
} from '../day-and-time/user-date.helpers';
import type { TimelineMoment } from '../day-timeline/day-timeline.domain';
import { toStartText } from '../day-timeline/timeline-moment.helpers';
import { toWeekStart } from '../task/due-picker.helpers';
import { toDaysOfRange, toShiftedDay } from '../task-view-plan/plan-dates.helpers';
import { toDayTitle, toShortDate } from '../task-view-plan/plan-text.helpers';
import type { PlanViewPlace, PlanViewSpan, ShownPlanDays } from './plan-view.domain';

const daysPerWeek = 7;

export function toReadEnd(
  { lastReadAt, daysAhead }: CalendarEventsRead,
  { history, now }: TimelineMoment
): string {
  if (lastReadAt === null) {
    return now.toString();
  }

  const timeZone = toTimeZoneAt(history, lastReadAt);
  return toCalendarReadWindow({ now: lastReadAt, timeZone, daysAhead }).timeMax;
}

export function toShownPlanDays(
  { span, move }: PlanViewPlace,
  timeline: TimelineMoment,
  readEnd: string
): ShownPlanDays {
  const { today } = timeline;
  const lastDay = toLastReadDay(timeline, readEnd);
  const length = span === 'day' ? 1 : daysPerWeek;
  const start = span === 'week' ? toWeekStartOf(timeline) : today;
  const lastMove = Math.floor(toDaysBetween(start, lastDay) / length);
  const shownMove = Math.min(move, lastMove);
  const firstShown = toShiftedDay(start, shownMove * length);
  const lastShown = toShiftedDay(firstShown, length - 1);
  const firstDay = firstShown < today ? today : firstShown;
  return {
    title: toPlanTitle(span, firstShown),
    move: shownMove,
    isLast: shownMove === lastMove,
    days: toDaysOfRange({ firstDay, lastDay: lastShown < lastDay ? lastShown : lastDay }),
  };
}

export function toLastReadDay({ today, history }: TimelineMoment, readEnd: string): string {
  const readDay = toUserDate(history, readEnd);
  return readDay < today ? today : readDay;
}

export function toDaysBetween(from: string, to: string): number {
  return Temporal.PlainDate.from(from).until(to).days;
}

export function toReadUntilText(readEnd: string, { history }: TimelineMoment): string {
  const timeZone = toTimeZoneAt(history, readEnd);
  const instant = Temporal.Instant.from(readEnd);
  const time = toStartText(instant, timeZone);
  const day = toCalendarDate(history, readEnd);
  const dayTitle = toDayTitle(day);
  return `Your calendar has been read until ${dayTitle} at ${time}.`;
}

function toPlanTitle(span: PlanViewSpan, firstShown: string): string {
  if (span === 'overbooked') {
    return 'Blocks with too much work';
  }

  return span === 'week' ? `Week of ${toShortDate(firstShown)}` : toDayTitle(firstShown);
}

function toWeekStartOf({ today, history, now }: TimelineMoment): string {
  const moment = now.toString();
  const firstDayOfWeek = toFirstDayOfWeekAt(history, moment);
  const date = Temporal.PlainDate.from(today);
  return toWeekStart(date, firstDayOfWeek).toString();
}
