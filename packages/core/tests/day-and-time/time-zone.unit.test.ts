import { describe, expect, it } from 'vitest';

import { saveDayAndTimeRequestSchema } from '../../src/day-and-time/day-and-time.domain';
import {
  isKnownTimeZone,
  listTimeZoneChoices,
  toPrimaryTimeZone,
} from '../../src/day-and-time/time-zone.helpers';

describe('primary time zone', () => {
  it('turns Asia/Calcutta into Asia/Kolkata', () => {
    expect(toPrimaryTimeZone('Asia/Calcutta')).toBe('Asia/Kolkata');
  });

  it('turns Europe/Kiev into Europe/Kyiv', () => {
    expect(toPrimaryTimeZone('Europe/Kiev')).toBe('Europe/Kyiv');
  });

  it('keeps America/New_York as it is', () => {
    expect(toPrimaryTimeZone('America/New_York')).toBe('America/New_York');
  });

  it('does not know a name that is not a time zone', () => {
    expect(isKnownTimeZone('Mars/Olympus_Mons')).toBe(false);
  });

  it('turns an alias in a save request into its primary identifier', () => {
    const request = {
      dayStartsAt: '04:00',
      timeZoneMode: 'fixed',
      timeZone: 'Asia/Calcutta',
      firstDayOfWeek: 'monday',
    };

    expect(saveDayAndTimeRequestSchema.parse(request)).toEqual({
      dayStartsAt: '04:00',
      timeZoneMode: 'fixed',
      timeZone: 'Asia/Kolkata',
      firstDayOfWeek: 'monday',
    });
  });
});

describe('time zone choices', () => {
  it('offers Asia/Kolkata and Europe/Kyiv but not their aliases Asia/Calcutta and Europe/Kiev', () => {
    const timeZones = listTimeZoneChoices().map(choice => choice.timeZone);

    expect(timeZones).toEqual(expect.arrayContaining(['Asia/Kolkata', 'Europe/Kyiv']));
    expect(timeZones).not.toContain('Asia/Calcutta');
    expect(timeZones).not.toContain('Europe/Kiev');
  });

  it('offers no alias of another choice', () => {
    const timeZones = listTimeZoneChoices().map(choice => choice.timeZone);
    const primaryTimeZones = timeZones.map(toPrimaryTimeZone);

    expect(primaryTimeZones).toEqual(timeZones);
  });

  it('labels New York with its generic name and city', () => {
    const newYork = listTimeZoneChoices().find(choice => choice.timeZone === 'America/New_York');

    expect(newYork).toEqual({
      timeZone: 'America/New_York',
      label: 'Eastern Time - New York City',
    });
  });
});
