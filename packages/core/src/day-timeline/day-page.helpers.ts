import { Temporal } from 'temporal-polyfill';

import { findBlocksOfTitle } from '../block/block-name.helpers';
import type { Block } from '../block/block.domain';
import { toOverText } from '../block-screen/block-outlook.helpers';
import { dayNames } from '../day-and-time/day-and-time.domain';
import { toDayOfTheWeek } from '../day-and-time/user-date.helpers';
import type { PlannedEvent } from '../plan-view/plan-view.domain';
import { toEventPlanner, toPlanTimeline } from '../plan-view/planned-events.helpers';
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
  const { daysFromToday, isRunGoing, calendarRead, blocks } = input;
  const shownDay = toShownDay(input);
  const { date, isToday } = shownDay;
  const read = toDayEvents(input, shownDay);
  const moment = toTimelineMoment({
    ...input,
    calendarRead: { ...calendarRead, events: read.events },
  });
  const dayOfTheWeek = toDayOfTheWeek(date);
  const dayName = nearbyDayNames[daysFromToday] ?? dayNames[dayOfTheWeek];
  const events = moment.events.filter(event => isOnDate(event, date));
  const planned = listEventsWithWork(input, moment, date);
  const eventRows = events.map(event => toEventRow(event, moment, { blocks, planned }));
  const canHaveFreeTime = isToday && !isRunGoing;
  const rows = canHaveFreeTime ? withFreeTime(eventRows, events, moment) : eventRows;
  return {
    title: `${dayName}, ${toMonthDayText(date, moment.today)}`,
    emptyText: isToday ? 'Nothing is planned today.' : 'Nothing is planned on this day.',
    rows,
    readState: isToday && rows.length > 0 ? 'ready' : read.readState,
  };
}

function listEventsWithWork(
  input: DayPageInput,
  { events }: TimelineMoment,
  date: string
): PlannedEvent[] {
  const timeline = toPlanTimeline(input);
  const otherEvents = timeline.events.filter(event => !isOnDate(event, date));
  const dayEvents = events.filter(event => isOnDate(event, date));
  const known = [...otherEvents, ...dayEvents].sort((first, second) =>
    Temporal.Instant.compare(first.startsAt, second.startsAt)
  );
  const planUntil = toEventPlanner(input, { ...timeline, events: known });
  return planUntil(date);
}

function withFreeTime(rows: DayRow[], events: TimelineEvent[], moment: TimelineMoment): DayRow[] {
  if (events.length === 0 || moment.eventOnNow !== null) {
    return rows;
  }

  const startedCount = events.filter(event => isReached(event.startsAt, moment.now)).length;
  const freeTimeRow = toFreeTimeRow(moment);
  return [...rows.slice(0, startedCount), freeTimeRow, ...rows.slice(startedCount)];
}

function toEventRow(
  event: TimelineEvent,
  { now, timeZone, eventOnNow }: TimelineMoment,
  { blocks, planned }: { blocks: Block[]; planned: PlannedEvent[] }
): DayRow {
  const { id, title, startsAt, endsAt } = event;
  const [block] = findBlocksOfTitle(blocks, title);
  const row = {
    id,
    time: toStartText(startsAt, timeZone),
    title,
    isNow: event === eventOnNow,
    blockId: block?.id ?? null,
  };

  if (isReached(endsAt, now)) {
    return { ...row, detail: 'done', isOver: false };
  }

  const overMinutes = planned.find(one => one.event === event)?.overMinutes ?? 0;
  const isOver = overMinutes > 0;
  return {
    ...row,
    detail: isOver ? toOverText(overMinutes) : toLengthText(startsAt, endsAt),
    isOver,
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
    isOver: false,
    blockId: null,
  };
}
