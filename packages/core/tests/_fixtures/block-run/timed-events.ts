import type { CalendarEvent } from '../../../src/calendar/calendar';
import { toTimelineMoment } from '../../../src/day-timeline/timeline-moment.helpers';
import type { TimelineEvent } from '../../../src/day-timeline/day-timeline.domain';

export function toTimedEvent(
  googleEventId: string,
  title: string,
  [start, end]: [string, string]
): CalendarEvent {
  return {
    kind: 'timed',
    googleEventId,
    title,
    startsAt: `2026-12-28T${start}:00.000Z`,
    endsAt: `2026-12-28T${end}:00.000Z`,
  };
}

export function toEvents(events: CalendarEvent[]): TimelineEvent[] {
  const moment = toTimelineMoment({
    calendarRead: { events, lastReadAt: null, blocksCalendarReads: [], daysAhead: 2 },
    dayAndTimeHistory: [],
    deviceTimeZone: 'UTC',
    now: '2026-12-28T12:00:00.000Z',
    isRunGoing: false,
    dayRead: null,
  });
  return moment.events;
}

export function toMoment(time: string): number {
  return Date.parse(`2026-12-28T${time}Z`);
}
