import { Temporal } from 'temporal-polyfill';

import { toClockText } from '../day-and-time/user-date.helpers';
import { toReturnsAt } from '../routine-run/background-step.helpers';
import type { BackgroundTask } from '../routine-run/background-task.domain';
import type { DayOutlook } from '../routine-run/day-outlook.domain';
import { toFreeTimeText, toRestOfDayText } from './announcement-texts.helpers';
import type { FreeTimeEnd } from './day-announcements.domain';

export function toFreeTimeEnd(
  { today, timeZone, laterEvents }: DayOutlook,
  background: BackgroundTask[],
  now: number
): FreeTimeEnd {
  const next = laterEvents.find(({ date, startsAt }) => date === today && startsAt > now);
  const nextStartsAt = next?.startsAt ?? Number.POSITIVE_INFINITY;
  const returnsAt = Math.min(...background.map(toReturnsAt).filter(moment => moment > now));

  if (returnsAt < nextStartsAt) {
    const instant = Temporal.Instant.fromEpochMilliseconds(returnsAt);
    const endText = toClockText(instant, timeZone);
    return { endsAt: returnsAt, text: toFreeTimeText(endText, null) };
  }

  return next === undefined
    ? { endsAt: null, text: toRestOfDayText() }
    : { endsAt: next.startsAt, text: toFreeTimeText(next.startText, next.title) };
}
