import { Temporal } from 'temporal-polyfill';

import {
  type DayAndTimeHistory,
  type DayAndTimeSettings,
  type DayAndTimeVersion,
  type DayOfTheWeek,
  daysOfTheWeek,
  defaultDayStartsAt,
  defaultFirstDayOfWeek,
  defaultTimeZoneMode,
  shortDayNames,
} from './day-and-time.domain';
import { toDeviceRuleTimeZone } from './time-zone.helpers';
import type { SettingsChain } from './user-date.domain';

export function toUserDate(history: DayAndTimeHistory, moment: string): string {
  const instant = Temporal.Instant.from(moment);
  const defaults: DayAndTimeSettings = {
    dayStartsAt: defaultDayStartsAt,
    timeZoneMode: history[0].timeZoneMode,
    timeZone: history[0].timeZone,
    firstDayOfWeek: defaultFirstDayOfWeek,
  };
  const applyingVersions = history.filter(version =>
    hasTakenEffect(version.effectiveFrom, instant)
  );
  const start: SettingsChain = { settings: defaults, earliestDate: null };
  const chain = applyingVersions.reduce(
    (previous, version) => ({
      settings: version,
      earliestDate: toChainDate(previous, version.effectiveFrom),
    }),
    start
  );
  const date = toChainDate(chain, moment);
  return date.toString();
}

export function toDayAndTimeHistory(
  versions: DayAndTimeVersion[],
  deviceTimeZone: string
): DayAndTimeHistory {
  const [firstVersion, ...laterVersions] = versions;

  if (firstVersion !== undefined) {
    return [firstVersion, ...laterVersions];
  }

  const timeZone = toDeviceRuleTimeZone(deviceTimeZone);
  const defaultVersion: DayAndTimeVersion = {
    effectiveFrom: new Date(0).toISOString(),
    dayStartsAt: defaultDayStartsAt,
    timeZoneMode: defaultTimeZoneMode,
    timeZone,
    firstDayOfWeek: defaultFirstDayOfWeek,
  };
  return [defaultVersion];
}

export function toCalendarDate(history: DayAndTimeHistory, moment: string): string {
  const instant = Temporal.Instant.from(moment);
  const timeZone = toTimeZoneAt(history, moment);
  const zoned = instant.toZonedDateTimeISO(timeZone);
  return zoned.toPlainDate().toString();
}

export function toDayStart(history: DayAndTimeHistory, moment: string): Temporal.Instant {
  const instant = Temporal.Instant.from(moment);
  const userDate = toUserDate(history, moment);
  const date = Temporal.PlainDate.from(userDate);
  return history
    .flatMap(version => [
      toSettingsDayStart(version, date),
      Temporal.Instant.from(version.effectiveFrom),
    ])
    .filter(start => {
      const startText = start.toString();
      return toUserDate(history, startText) === userDate;
    })
    .reduce(toEarlier, instant);
}

export function toShortDayName(date: string): string {
  const day = toDayOfTheWeek(date);
  return shortDayNames[day];
}

export function toDayOfTheWeek(date: string): DayOfTheWeek {
  const { dayOfWeek } = Temporal.PlainDate.from(date);
  return daysOfTheWeek[dayOfWeek - 1] ?? 'monday';
}

export function toClockText(instant: Temporal.Instant, timeZone: string): string {
  const { hour, minute } = instant.toZonedDateTimeISO(timeZone);
  const [hourText, minuteText] = [hour, minute].map(part => String(part).padStart(2, '0'));
  return `${hourText}:${minuteText}`;
}

export function toVersionAt(history: DayAndTimeHistory, moment: string): DayAndTimeVersion {
  const instant = Temporal.Instant.from(moment);
  const applyingVersions = history.filter(version =>
    hasTakenEffect(version.effectiveFrom, instant)
  );
  return applyingVersions.at(-1) ?? history[0];
}

export function toTimeZoneAt(history: DayAndTimeHistory, moment: string): string {
  return toVersionAt(history, moment).timeZone;
}

export function toFirstDayOfWeekAt(history: DayAndTimeHistory, moment: string): DayOfTheWeek {
  return toVersionAt(history, moment).firstDayOfWeek;
}

function toEarlier(first: Temporal.Instant, second: Temporal.Instant): Temporal.Instant {
  return Temporal.Instant.compare(first, second) <= 0 ? first : second;
}

function hasTakenEffect(effectiveFrom: string, instant: Temporal.Instant): boolean {
  const changedAt = Temporal.Instant.from(effectiveFrom);
  return Temporal.Instant.compare(changedAt, instant) <= 0;
}

function toChainDate(
  { settings, earliestDate }: SettingsChain,
  moment: string
): Temporal.PlainDate {
  const instant = Temporal.Instant.from(moment);
  const date = toSettingsDate(settings, instant);

  if (earliestDate !== null && Temporal.PlainDate.compare(earliestDate, date) > 0) {
    return earliestDate;
  }

  return date;
}

function toSettingsDate(
  settings: DayAndTimeSettings,
  instant: Temporal.Instant
): Temporal.PlainDate {
  const clock = instant.toZonedDateTimeISO(settings.timeZone);
  const clockDate = clock.toPlainDate();
  return hasDayStarted(settings, clockDate, instant) ? clockDate : clockDate.subtract({ days: 1 });
}

function hasDayStarted(
  settings: DayAndTimeSettings,
  date: Temporal.PlainDate,
  instant: Temporal.Instant
): boolean {
  const dayStart = toSettingsDayStart(settings, date);
  return Temporal.Instant.compare(dayStart, instant) <= 0;
}

function toSettingsDayStart(
  settings: DayAndTimeSettings,
  date: Temporal.PlainDate
): Temporal.Instant {
  const plainTime = Temporal.PlainTime.from(settings.dayStartsAt);
  const dayStart = date.toZonedDateTime({ timeZone: settings.timeZone, plainTime });
  return dayStart.toInstant();
}
