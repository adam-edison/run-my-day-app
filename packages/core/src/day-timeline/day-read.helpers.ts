import { Temporal } from 'temporal-polyfill';

import type { CalendarEvent, CalendarEventsRead } from '../calendar/calendar.domain';
import { toCalendarReadWindow } from '../calendar/calendar-read-window.helpers';
import type { DayAndTimeHistory } from '../day-and-time/day-and-time.domain';
import { toDayAndTimeHistory, toTimeZoneAt, toUserDate } from '../day-and-time/user-date.helpers';
import type { ShownDayInput, DayReadState, ShownDay } from './day-timeline.domain';

export function toShownDay({
  calendarRead,
  dayAndTimeHistory,
  deviceTimeZone,
  now,
  daysFromToday,
}: ShownDayInput): ShownDay {
  const history = toDayAndTimeHistory(dayAndTimeHistory, deviceTimeZone);
  const today = toUserDate(history, now);
  const date = Temporal.PlainDate.from(today).add({ days: daysFromToday }).toString();
  const isToday = daysFromToday === 0;
  const { lastReadAt, blocksCalendarReads } = calendarRead;
  const hasNoCalendar = blocksCalendarReads.length === 0;
  const isCovered =
    lastReadAt === null
      ? isToday && hasNoCalendar
      : isInsideRead({ ...calendarRead, lastReadAt }, history, date);
  return { date, isToday, isCovered, needsRead: !(isToday && isCovered) };
}

export function toDayEvents(
  { calendarRead, dayRead }: ShownDayInput,
  { date, isCovered, needsRead }: ShownDay
): { events: CalendarEvent[]; readState: DayReadState } {
  const { events: savedEvents } = calendarRead;

  if (!needsRead || dayRead?.date !== date) {
    return { events: savedEvents, readState: isCovered ? 'ready' : 'loading' };
  }

  if (dayRead.events !== null) {
    return { events: dayRead.events, readState: 'ready' };
  }

  const unreadState = dayRead.hasFailed ? 'failed' : 'loading';
  return { events: savedEvents, readState: isCovered ? 'ready' : unreadState };
}

function isInsideRead(
  { lastReadAt, daysAhead }: CalendarEventsRead & { lastReadAt: string },
  history: DayAndTimeHistory,
  date: string
): boolean {
  const timeZone = toTimeZoneAt(history, lastReadAt);
  const { timeMin, timeMax } = toCalendarReadWindow({ now: lastReadAt, timeZone, daysAhead });
  return toUserDate(history, timeMin) < date && date < toUserDate(history, timeMax);
}
