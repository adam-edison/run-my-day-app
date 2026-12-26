import type { CalendarEvent } from '../../../src/calendar/calendar.domain';
import { toDayPage, toHomeDay } from '../../../src/day-timeline/day-timeline';

interface UtcDay {
  now: string;
  events: CalendarEvent[];
  isRunGoing?: boolean;
  lastReadAt?: string | null;
  daysAhead?: number;
}

export function timed(title: string, startsAt: string, endsAt: string): CalendarEvent {
  return {
    kind: 'timed',
    googleEventId: `${title} ${startsAt}`,
    title,
    startsAt: `${startsAt}:00.000Z`,
    endsAt: `${endsAt}:00.000Z`,
  };
}

export function readDayPage(day: UtcDay, daysFromToday = 0) {
  return toDayPage({ ...toInput(day), daysFromToday });
}

export function readDayRows(day: UtcDay, daysFromToday = 0): string[] {
  const { rows } = readDayPage(day, daysFromToday);
  return rows.map(({ time, title, detail, isNow }) =>
    [time, title, detail, ...(isNow ? ['now'] : [])].join(' | ')
  );
}

export function readHomeDay(day: UtcDay) {
  return toHomeDay(toInput(day));
}

function toInput({ now, events, isRunGoing = false, lastReadAt = null, daysAhead = 2 }: UtcDay) {
  return {
    calendarRead: { events, lastReadAt, daysAhead },
    dayAndTimeHistory: [],
    deviceTimeZone: 'UTC',
    now: `${now}:00.000Z`,
    isRunGoing,
  };
}
