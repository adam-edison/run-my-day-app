import {
  type DayAndTimeVersion,
  defaultDayStartsAt,
  defaultFirstDayOfWeek,
  defaultTimeZoneMode,
  type SaveDayAndTimeRequest,
} from '../day-and-time/day-and-time.domain';
import { toDeviceTimeZones } from '../day-and-time/time-zone.helpers';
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

  const [timeZone = null] = toDeviceTimeZones(deviceTimeZone);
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
  const [timeZone] = toDeviceTimeZones(deviceTimeZone);

  if (timeZone === undefined) {
    return [];
  }

  if (latest === undefined) {
    return [
      {
        dayStartsAt: defaultDayStartsAt,
        timeZoneMode: defaultTimeZoneMode,
        timeZone,
        firstDayOfWeek: defaultFirstDayOfWeek,
      },
    ];
  }

  if (latest.timeZoneMode !== 'automatic' || timeZone === latest.timeZone) {
    return [];
  }

  const { dayStartsAt, firstDayOfWeek } = latest;
  return [{ dayStartsAt, timeZoneMode: 'automatic', timeZone, firstDayOfWeek }];
}
