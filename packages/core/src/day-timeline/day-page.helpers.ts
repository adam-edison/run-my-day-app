import { Temporal } from 'temporal-polyfill';

import { toCalendarReadWindow } from '../calendar/calendar-read-window.helpers';
import { dayNames } from '../day-and-time/day-and-time.domain';
import { toDayOfTheWeek, toUserDate } from '../day-and-time/user-date.helpers';
import { toMonthDayText } from '../task/due-text.helpers';
import type {
  DayPage,
  DayPageInput,
  DayRow,
  TimelineEvent,
  TimelineMoment,
} from './day-timeline.domain';
import {
  freeTimeTitle,
  isReached,
  toFreeTimeStart,
  toLengthText,
  toStartText,
  toTimelineMoment,
} from './timeline-moment.helpers';

const nearbyDayNames: Record<number, string> = { [-1]: 'Yesterday', 0: 'Today', 1: 'Tomorrow' };

export function toDayPage(input: DayPageInput): DayPage {
  const { daysFromToday, isRunGoing } = input;
  const moment = toTimelineMoment(input);
  const { today } = moment;
  const date = Temporal.PlainDate.from(today).add({ days: daysFromToday }).toString();
  const dayOfTheWeek = toDayOfTheWeek(date);
  const dayName = nearbyDayNames[daysFromToday] ?? dayNames[dayOfTheWeek];
  const isToday = daysFromToday === 0;
  const { firstDate, lastDate } = toReadDates(input, moment);
  return {
    title: `${dayName}, ${toMonthDayText(date, today)}`,
    emptyText: isToday ? 'Nothing is planned today.' : 'Nothing is planned on this day.',
    rows: toRows(moment, date, isToday && !isRunGoing),
    hasPreviousDay: date > firstDate,
    hasNextDay: date < lastDate,
  };
}

function toReadDates(
  { calendarRead }: DayPageInput,
  { history, timeZone, now, today }: TimelineMoment
): { firstDate: string; lastDate: string } {
  const { timeMin, timeMax } = toCalendarReadWindow({
    now: calendarRead.lastReadAt ?? now.toString(),
    timeZone,
    daysAhead: calendarRead.daysAhead,
  });
  const firstRead = toUserDate(history, timeMin);
  const lastRead = toUserDate(history, timeMax);
  return {
    firstDate: firstRead < today ? firstRead : today,
    lastDate: lastRead > today ? lastRead : today,
  };
}

function toRows(moment: TimelineMoment, date: string, canHaveFreeTime: boolean): DayRow[] {
  const events = moment.events.filter(event => event.date === date);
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
