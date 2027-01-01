import type { BlockSchedule } from '../block-run/block-schedule.domain';
import { toClockText } from '../day-and-time/user-date.helpers';
import type { TimelineMoment } from '../day-timeline/day-timeline.domain';
import { isReached } from '../day-timeline/timeline-moment.helpers';
import type { DayOutlook } from './day-outlook.domain';
import { isAsleep } from './sleep-following.helpers';

export function toDayOutlook(
  { events, now, today, timeZone }: TimelineMoment,
  schedule: BlockSchedule
): DayOutlook {
  const { eventsOnNow, unmatchedOnNow } = schedule;
  const isSleeping = isAsleep(schedule);
  const later = events.filter(({ startsAt }) => !isReached(startsAt, now));
  return {
    today,
    timeZone,
    isReserved: isSleeping || unmatchedOnNow.length > 0,
    blocksOnNow: isSleeping ? [] : eventsOnNow,
    laterEvents: later.map(({ title, firstDate, startsAt }) => ({
      title,
      date: firstDate,
      startsAt: startsAt.epochMilliseconds,
      startText: toClockText(startsAt, timeZone),
    })),
  };
}
