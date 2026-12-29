import { type RawTimeZone, rawTimeZones } from '@vvo/tzdb';
import { Temporal } from 'temporal-polyfill';

import type { TimeZoneChoice, ZoneOffset } from './day-and-time.domain';

const NANOSECONDS_PER_MINUTE = 60_000_000_000;

const MINUTES_PER_HOUR = 60;

const utcTimeZone = 'UTC';

const offsetTimeZone = /^[+-]/;

const gmtOffsetTimeZone = /^Etc\/GMT([+-])(\d{1,2})$/;

const utcZone: RawTimeZone = {
  name: utcTimeZone,
  alternativeName: 'Coordinated Universal Time',
  group: [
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
  ],
  continentCode: '',
  continentName: '',
  countryName: '',
  countryCode: '',
  mainCities: [],
  rawOffsetInMinutes: 0,
  abbreviation: 'UTC',
  rawFormat: '+00:00 Coordinated Universal Time',
};

const listedTimeZones = [utcZone, ...rawTimeZones];

const timeZoneNames = listedTimeZones.flatMap(zone =>
  zone.group.map(name => ({ name, primaryTimeZone: zone.name }))
);

const primaryTimeZoneEntries = timeZoneNames.map(
  ({ name, primaryTimeZone }) => [name, primaryTimeZone] as const
);

const primaryTimeZoneByName = new Map(primaryTimeZoneEntries);

const primaryTimeZoneNames = listedTimeZones.map(zone => zone.name);

const primaryTimeZones = new Set(primaryTimeZoneNames);

const mainCityEntries = listedTimeZones.map(zone => [zone.name, zone.mainCities[0]] as const);

const mainCityByName = new Map(mainCityEntries);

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
  return isKnownTimeZone(deviceTimeZone) ? [toPrimaryTimeZone(deviceTimeZone)] : [];
}

export function toDeviceRuleTimeZone(deviceTimeZone: string): string {
  const [timeZone] = toDeviceTimeZones(deviceTimeZone);

  if (timeZone !== undefined) {
    return timeZone;
  }

  const match = gmtOffsetTimeZone.exec(deviceTimeZone);

  if (match === null) {
    return utcTimeZone;
  }

  const [, sign, hours = ''] = match;
  const offsetSign = sign === '+' ? '-' : '+';
  return `${offsetSign}${hours.padStart(2, '0')}:00`;
}

export function toTimeZonePlace(timeZone: string): string {
  if (offsetTimeZone.test(timeZone)) {
    return `GMT${timeZone}`;
  }

  const placeName = toPlaceName(timeZone);
  const mainCity = mainCityByName.get(timeZone) ?? placeName;
  return mainCity.includes(placeName) ? placeName : mainCity;
}

export function listTimeZoneChoices(
  moment: string,
  zones: RawTimeZone[] = listedTimeZones
): TimeZoneChoice[] {
  const instant = Temporal.Instant.from(moment);
  const zoneOffsets = zones.flatMap(zone => toZoneOffsets(zone, instant));
  const sortedZoneOffsets = zoneOffsets.sort(compareZoneOffsets);
  return sortedZoneOffsets.map(toTimeZoneChoice);
}

export function readOffsetsInMinutes(timeZone: string, moment: string): number[] {
  const instant = Temporal.Instant.from(moment);
  return toOffsetsInMinutes(timeZone, instant);
}

function toZoneOffsets(zone: RawTimeZone, instant: Temporal.Instant): ZoneOffset[] {
  const place = [zone.alternativeName, ...zone.mainCities.slice(0, 1)].join(' - ');
  const offsetsInMinutes = toOffsetsInMinutes(zone.name, instant);
  return offsetsInMinutes.map(offsetInMinutes => ({ zone, place, offsetInMinutes }));
}

function toOffsetsInMinutes(timeZone: string, instant: Temporal.Instant): number[] {
  try {
    const { offsetNanoseconds } = instant.toZonedDateTimeISO(timeZone);
    return [offsetNanoseconds / NANOSECONDS_PER_MINUTE];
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
