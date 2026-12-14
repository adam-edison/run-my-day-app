import { rawTimeZones } from '@vvo/tzdb';

import type { TimeZoneChoice } from './day-and-time.domain';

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

export function listTimeZoneChoices(): TimeZoneChoice[] {
  return rawTimeZones.map(zone => ({
    timeZone: zone.name,
    label: [zone.alternativeName, ...zone.mainCities.slice(0, 1)].join(' - '),
  }));
}
