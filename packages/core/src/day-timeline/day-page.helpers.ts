import { dayNames } from '../day-and-time/day-and-time.domain';
import { toDayOfTheWeek } from '../day-and-time/user-date.helpers';
import { toMonthDayText } from '../task/due-text.helpers';
import { toDayEvents, toShownDay } from './day-read.helpers';
import type {
  DayPage,
  DayPageInput,
  DayRow,
  TimelineEvent,
  TimelineMoment,
} from './day-timeline.domain';
import {
  freeTimeTitle,
  isOnDate,
  isReached,
  toFreeTimeStart,
  toLengthText,
  toStartText,
  toTimelineMoment,
} from './timeline-moment.helpers';

const nearbyDayNames: Record<number, string> = { [-1]: 'Yesterday', 0: 'Today', 1: 'Tomorrow' };

export function toDayPage(input: DayPageInput): DayPage {
  const { daysFromToday, isRunGoing, calendarRead } = input;
  const shownDay = toShownDay(input);
  const { date, isToday } = shownDay;
  const { events, readState } = toDayEvents(input, shownDay);
  const moment = toTimelineMoment({ ...input, calendarRead: { ...calendarRead, events } });
  const dayOfTheWeek = toDayOfTheWeek(date);
  const dayName = nearbyDayNames[daysFromToday] ?? dayNames[dayOfTheWeek];
  const rows = toRows(moment, date, isToday && !isRunGoing);
  return {
    title: `${dayName}, ${toMonthDayText(date, moment.today)}`,
    emptyText: isToday ? 'Nothing is planned today.' : 'Nothing is planned on this day.',
    rows,
    readState: isToday && rows.length > 0 ? 'ready' : readState,
  };
}

function toRows(moment: TimelineMoment, date: string, canHaveFreeTime: boolean): DayRow[] {
  const events = moment.events.filter(event => isOnDate(event, date));
  const rows = events.map(event => toEventRow(event, moment));
  const isFree = canHaveFreeTime && events.length > 0 && moment.eventOnNow === null;

  if (!isFree) {
    return rows;
  }

  const startedCount = events.filter(event => isReached(event.startsAt, moment.now)).length;
  const freeTimeRow = toFreeTimeRow(moment);
  return [...rows.slice(0, startedCount), freeTimeRow, ...rows.slice(startedCount)];
}

function toEventRow(event: TimelineEvent, { now, timeZone, eventOnNow }: TimelineMoment): DayRow {
  const { id, title, startsAt, endsAt } = event;
  return {
    id,
    time: toStartText(startsAt, timeZone),
    title,
    detail: isReached(endsAt, now) ? 'done' : toLengthText(startsAt, endsAt),
    isNow: event === eventOnNow,
  };
}

function toFreeTimeRow(moment: TimelineMoment): DayRow {
  const { nextEvent, timeZone } = moment;
  const startsAt = toFreeTimeStart(moment);
  return {
    id: 'free-time',
    time: toStartText(startsAt, timeZone),
    title: freeTimeTitle,
    detail: nextEvent === null ? 'rest of the day' : toLengthText(startsAt, nextEvent.startsAt),
    isNow: true,
  };
}
