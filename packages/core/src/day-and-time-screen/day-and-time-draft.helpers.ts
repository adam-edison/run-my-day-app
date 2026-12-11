import {
  type DayAndTimeVersion,
  defaultDayStartsAt,
  defaultFirstDayOfWeek,
} from '../day-and-time/day-and-time.domain';
import { isKnownTimeZone, toPrimaryTimeZone } from '../day-and-time/time-zone.helpers';
import type { DayAndTimeDraft } from './day-and-time-screen.domain';

export function toDayAndTimeDraft(
  history: DayAndTimeVersion[],
  deviceTimeZone: string
): DayAndTimeDraft {
  const latest = history.at(-1);

  if (latest !== undefined) {
    const { dayStartsAt, timeZone, firstDayOfWeek } = latest;
    return { dayStartsAt, timeZone, firstDayOfWeek };
  }

  const timeZone = isKnownTimeZone(deviceTimeZone) ? toPrimaryTimeZone(deviceTimeZone) : null;
  return { dayStartsAt: defaultDayStartsAt, timeZone, firstDayOfWeek: defaultFirstDayOfWeek };
}
