import { type RawTimeZone, rawTimeZones } from '@vvo/tzdb';
import { Temporal } from 'temporal-polyfill';

import type { TimeZoneChoice, ZoneOffset } from './day-and-time.domain';

const NANOSECONDS_PER_MINUTE = 60_000_000_000;

const MINUTES_PER_HOUR = 60;

const utcTimeZoneNames = new Set([
  'UTC',
  'Etc/UTC',
  'UCT',
  'Etc/UCT',
  'Universal',
  'Etc/Universal',
  'Zulu',
  'Etc/Zulu',
  'GMT',
  'Etc/GMT',
  'GMT0',
  'Etc/GMT0',
  'GMT+0',
  'Etc/GMT+0',
  'GMT-0',
  'Etc/GMT-0',
  'Greenwich',
  'Etc/Greenwich',
]);

const utcStandInTimeZone = 'Africa/Abidjan';

const timeZoneNames = rawTimeZones.flatMap(zone =>
  zone.group.map(name => ({ name, primaryTimeZone: zone.name }))
);

const primaryTimeZoneEntries = timeZoneNames.map(
  ({ name, primaryTimeZone }) => [name, primaryTimeZone] as const
);

const primaryTimeZoneByName = new Map(primaryTimeZoneEntries);

const primaryTimeZoneNames = rawTimeZones.map(zone => zone.name);

const primaryTimeZones = new Set(primaryTimeZoneNames);

export function isKnownTimeZone(timeZone: string): boolean {
  return primaryTimeZoneByName.has(timeZone);
}

export function isPrimaryTimeZone(timeZone: string): boolean {
  return primaryTimeZones.has(timeZone);
}

export function toPrimaryTimeZone(timeZone: string): string {
  const primaryTimeZone = primaryTimeZoneByName.get(timeZone);

  if (primaryTimeZone === undefined) {
    throw new Error('The time zone is not in the time zone list');
  }

  return primaryTimeZone;
}

export function toDeviceTimeZones(deviceTimeZone: string): string[] {
  const timeZone = utcTimeZoneNames.has(deviceTimeZone) ? utcStandInTimeZone : deviceTimeZone;
  return isKnownTimeZone(timeZone) ? [toPrimaryTimeZone(timeZone)] : [];
}

export function toPrimaryTimeZoneOr<Fallback>(
  timeZone: string,
  fallback: Fallback
): string | Fallback {
  return primaryTimeZoneByName.get(timeZone) ?? fallback;
}

export function listTimeZoneChoices(
  moment: string,
  zones: RawTimeZone[] = rawTimeZones
): TimeZoneChoice[] {
  const instant = Temporal.Instant.from(moment);
  const zoneOffsets = zones.flatMap(zone => toZoneOffsets(zone, instant));
  const sortedZoneOffsets = zoneOffsets.sort(compareZoneOffsets);
  return sortedZoneOffsets.map(toTimeZoneChoice);
}

function toZoneOffsets(zone: RawTimeZone, instant: Temporal.Instant): ZoneOffset[] {
  const place = [zone.alternativeName, ...zone.mainCities.slice(0, 1)].join(' - ');

  try {
    const { offsetNanoseconds } = instant.toZonedDateTimeISO(zone.name);
    return [{ zone, place, offsetInMinutes: offsetNanoseconds / NANOSECONDS_PER_MINUTE }];
  } catch {
    return [];
  }
}

function toTimeZoneChoice({ zone, place, offsetInMinutes }: ZoneOffset): TimeZoneChoice {
  const gmtOffset = formatGmtOffset(offsetInMinutes);
  const placeNames = zone.group.map(toPlaceName);
  return {
    timeZone: zone.name,
    label: `(${gmtOffset}) ${place}`,
    offsetInMinutes,
    searchTerms: [
      gmtOffset,
      zone.alternativeName,
      ...zone.mainCities,
      zone.countryName,
      ...placeNames,
    ],
  };
}

function formatGmtOffset(offsetInMinutes: number): string {
  const sign = offsetInMinutes < 0 ? '-' : '+';
  const minutesAway = Math.abs(offsetInMinutes);
  const hours = Math.floor(minutesAway / MINUTES_PER_HOUR);
  const minutes = minutesAway % MINUTES_PER_HOUR;

  if (minutes === 0) {
    return `GMT${sign}${hours}`;
  }

  return `GMT${sign}${hours}:${String(minutes).padStart(2, '0')}`;
}

function toPlaceName(timeZone: string): string {
  const lastPart = timeZone.split('/').at(-1) ?? timeZone;
  return lastPart.replaceAll('_', ' ');
}

function compareZoneOffsets(first: ZoneOffset, second: ZoneOffset): number {
  return first.offsetInMinutes - second.offsetInMinutes || first.place.localeCompare(second.place);
}
