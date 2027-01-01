import type { Block } from '../../../src/block/block';
import type { BlockSchedule } from '../../../src/block-run/block-schedule.domain';
import { toBlockSchedule } from '../../../src/block-run/block-schedule.helpers';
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
    startsAt: `${toDayTime(start)}:00.000Z`,
    endsAt: `${toDayTime(end)}:00.000Z`,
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
  return Date.parse(`${toDayTime(time)}Z`);
}

export function toScheduleOf(events: TimelineEvent[], blocks: Block[], now: number): BlockSchedule {
  return toBlockSchedule(events, { blocks, startedEvents: [] }, now);
}

function toDayTime(time: string): string {
  return time.includes('T') ? time : `2026-12-28T${time}`;
}
