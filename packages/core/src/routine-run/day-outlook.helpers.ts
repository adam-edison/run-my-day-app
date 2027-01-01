import type { BlockSchedule } from '../block-run/block-schedule.domain';
import { toClockText } from '../day-and-time/user-date.helpers';
import type { TimelineMoment } from '../day-timeline/day-timeline.domain';
import { isReached } from '../day-timeline/timeline-moment.helpers';
import type { DayOutlook } from './day-outlook.domain';

export function toDayOutlook(
  { events, now, today, timeZone }: TimelineMoment,
  { eventsOnNow, unmatchedOnNow }: BlockSchedule
): DayOutlook {
  const later = events.filter(({ startsAt }) => !isReached(startsAt, now));
  return {
    today,
    timeZone,
    isReserved: unmatchedOnNow.length > 0,
    blocksOnNow: eventsOnNow,
    laterEvents: later.map(({ title, firstDate, startsAt }) => ({
      title,
      date: firstDate,
      startsAt: startsAt.epochMilliseconds,
      startText: toClockText(startsAt, timeZone),
    })),
  };
}
