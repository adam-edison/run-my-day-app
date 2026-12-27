import { Temporal } from 'temporal-polyfill';

import type { CalendarEvent } from '../calendar/calendar.domain';
import type { DayAndTimeHistory } from '../day-and-time/day-and-time.domain';
import {
  toClockText,
  toDayAndTimeHistory,
  toDayStart,
  toTimeZoneAt,
  toUserDate,
} from '../day-and-time/user-date.helpers';
import { formatEstimate } from '../task/task-estimate.helpers';
import type { DayTimelineInput, TimelineEvent, TimelineMoment } from './day-timeline.domain';

const SECONDS_PER_MINUTE = 60;

export const freeTimeTitle = 'Free time';

export function toTimelineMoment({
  calendarRead,
  dayAndTimeHistory,
  deviceTimeZone,
  now: nowText,
}: DayTimelineInput): TimelineMoment {
  const history = toDayAndTimeHistory(dayAndTimeHistory, deviceTimeZone);
  const now = Temporal.Instant.from(nowText);
  const today = toUserDate(history, nowText);
  const events = calendarRead.events
    .flatMap(event => toTimelineEvent(event, history))
    .sort((first, second) => Temporal.Instant.compare(first.startsAt, second.startsAt));
  const eventsOnNow = events.filter(
    event => isReached(event.startsAt, now) && !isReached(event.endsAt, now)
  );
  const nextEvent = events.find(
    event => event.firstDate === today && !isReached(event.startsAt, now)
  );
  return {
    history,
    timeZone: toTimeZoneAt(history, nowText),
    now,
    today,
    events,
    eventOnNow: eventsOnNow.at(-1) ?? null,
    nextEvent: nextEvent ?? null,
  };
}

export function toFreeTimeStart({ history, now, events }: TimelineMoment): Temporal.Instant {
  const nowText = now.toString();
  const dayStart = toDayStart(history, nowText);
  return events
    .map(event => event.endsAt)
    .filter(endsAt => isReached(endsAt, now))
    .reduce(toLater, dayStart);
}

export function isOnDate({ firstDate, lastDate }: TimelineEvent, date: string): boolean {
  return firstDate <= date && date <= lastDate;
}

export function isReached(moment: Temporal.Instant, now: Temporal.Instant): boolean {
  return Temporal.Instant.compare(moment, now) <= 0;
}

export function toLengthText(from: Temporal.Instant, to: Temporal.Instant): string {
  const minutes = from.until(to).total('minutes');
  const wholeMinutes = Math.ceil(minutes);
  return formatEstimate(wholeMinutes * SECONDS_PER_MINUTE);
}

export function toStartText(startsAt: Temporal.Instant, timeZone: string): string {
  return toClockText(startsAt, timeZone).replace(/^0/, '');
}

function toTimelineEvent(event: CalendarEvent, history: DayAndTimeHistory): TimelineEvent[] {
  if (event.kind === 'allDay') {
    return [];
  }

  const title = event.title.trim();
  const startsAt = Temporal.Instant.from(event.startsAt);
  const endsAt = Temporal.Instant.from(event.endsAt);
  const beforeEnd = endsAt.subtract({ milliseconds: 1 });
  const lastMoment = toLater(startsAt, beforeEnd);
  const lastMomentText = lastMoment.toString();
  return [
    {
      id: event.googleEventId,
      title: title === '' ? 'No title' : title,
      firstDate: toUserDate(history, event.startsAt),
      lastDate: toUserDate(history, lastMomentText),
      startsAt,
      endsAt,
    },
  ];
}

function toLater(first: Temporal.Instant, second: Temporal.Instant): Temporal.Instant {
  return Temporal.Instant.compare(first, second) >= 0 ? first : second;
}
