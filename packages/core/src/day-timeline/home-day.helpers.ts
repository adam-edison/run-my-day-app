import { toShortDayName } from '../day-and-time/user-date.helpers';
import { toMonthDayText } from '../task/due-text.helpers';
import type { DayTimelineInput, HomeDay, TimelineMoment } from './day-timeline.domain';
import {
  freeTimeTitle,
  toLengthText,
  toStartText,
  toTimelineMoment,
} from './timeline-moment.helpers';

export function toHomeDay(input: DayTimelineInput): HomeDay {
  const moment = toTimelineMoment(input);
  const { today, timeZone, events, eventOnNow, nextEvent } = moment;
  const hasEvent = eventOnNow !== null || events.some(event => event.date === today);
  return {
    dateText: `${toShortDayName(today)}, ${toMonthDayText(today, today)}`,
    isEmpty: !hasEvent && !input.isRunGoing,
    now: toHomeNow(moment),
    next: nextEvent && {
      title: nextEvent.title,
      time: toStartText(nextEvent.startsAt, timeZone),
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
