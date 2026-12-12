import {
  type DayAndTimeVersion,
  defaultDayStartsAt,
  defaultFirstDayOfWeek,
  defaultTimeZoneMode,
  type SaveDayAndTimeRequest,
} from '../day-and-time/day-and-time.domain';
import { isKnownTimeZone, toPrimaryTimeZone } from '../day-and-time/time-zone.helpers';
import type { DayAndTimeDraft } from './day-and-time-screen.domain';

export function toDayAndTimeDraft(
  history: DayAndTimeVersion[],
  deviceTimeZone: string
): DayAndTimeDraft {
  const latest = history.at(-1);

  if (latest !== undefined) {
    const { dayStartsAt, timeZoneMode, timeZone, firstDayOfWeek } = latest;
    return { dayStartsAt, timeZoneMode, timeZone, firstDayOfWeek };
  }

  const timeZone = isKnownTimeZone(deviceTimeZone) ? toPrimaryTimeZone(deviceTimeZone) : null;
  return {
    dayStartsAt: defaultDayStartsAt,
    timeZoneMode: defaultTimeZoneMode,
    timeZone,
    firstDayOfWeek: defaultFirstDayOfWeek,
  };
}

export function toAutomaticTimeZoneRequests(
  history: DayAndTimeVersion[],
  deviceTimeZone: string
): SaveDayAndTimeRequest[] {
  const latest = history.at(-1);

  if (latest === undefined || latest.timeZoneMode !== 'automatic') {
    return [];
  }

  if (!isKnownTimeZone(deviceTimeZone)) {
    return [];
  }

  const timeZone = toPrimaryTimeZone(deviceTimeZone);

  if (timeZone === latest.timeZone) {
    return [];
  }

  const { dayStartsAt, firstDayOfWeek } = latest;
  return [{ dayStartsAt, timeZoneMode: 'automatic', timeZone, firstDayOfWeek }];
}
