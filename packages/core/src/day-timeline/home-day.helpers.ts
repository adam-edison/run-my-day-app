import { findBlocksOfTitle } from '../block/block-name.helpers';
import { toShortDayName } from '../day-and-time/user-date.helpers';
import { toMonthDayText } from '../task/due-text.helpers';
import { toDayEvents, toShownDay } from './day-read.helpers';
import type { HomeDay, HomeDayInput, TimelineMoment } from './day-timeline.domain';
import {
  freeTimeTitle,
  isOnDate,
  toLengthText,
  toStartText,
  toTimelineMoment,
} from './timeline-moment.helpers';

export function toHomeDay(input: HomeDayInput): HomeDay {
  const shownDay = toShownDay({ ...input, daysFromToday: 0 });
  const read = toDayEvents({ ...input, daysFromToday: 0 }, shownDay);
  const calendarRead = { ...input.calendarRead, events: read.events };
  const moment = toTimelineMoment({ ...input, calendarRead });
  const { today, timeZone, events, nextEvent } = moment;
  const hasEvent = events.some(event => isOnDate(event, today));
  const isEmpty = !hasEvent && !input.isRunGoing;
  const [nextBlock] = nextEvent === null ? [] : findBlocksOfTitle(input.blocks, nextEvent.title);
  return {
    dateText: `${toShortDayName(today)}, ${toMonthDayText(today, today)}`,
    isEmpty,
    readState: isEmpty ? read.readState : 'ready',
    now: toHomeNow(moment),
    next: nextEvent && {
      title: nextEvent.title,
      time: toStartText(nextEvent.startsAt, timeZone),
      blockId: nextBlock?.id ?? null,
    },
  };
}

function toHomeNow({ now, eventOnNow, nextEvent }: TimelineMoment): HomeDay['now'] {
  if (eventOnNow !== null) {
    return { title: eventOnNow.title, detail: `${toLengthText(now, eventOnNow.endsAt)} left` };
  }

  if (nextEvent === null) {
    return { title: freeTimeTitle, detail: 'For the rest of the day' };
  }

  return { title: freeTimeTitle, detail: `${toLengthText(now, nextEvent.startsAt)} left` };
}
