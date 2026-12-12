import { Temporal } from 'temporal-polyfill';

import {
  type DayAndTimeHistory,
  type DayAndTimeSettings,
  defaultDayStartsAt,
  defaultFirstDayOfWeek,
} from './day-and-time.domain';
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
  const plainTime = Temporal.PlainTime.from(settings.dayStartsAt);
  const dayStart = date.toZonedDateTime({ timeZone: settings.timeZone, plainTime });
  const dayStartInstant = dayStart.toInstant();
  return Temporal.Instant.compare(dayStartInstant, instant) <= 0;
}
