import { rawTimeZones } from '@vvo/tzdb';
import { describe, expect, it } from 'vitest';

import { saveDayAndTimeRequestSchema } from '../../src/day-and-time/day-and-time.domain';
import {
  isKnownTimeZone,
  listTimeZoneChoices,
  toPrimaryTimeZone,
} from '../../src/day-and-time/time-zone.helpers';
import {
  searchTimeZoneLabels,
  searchTimeZones,
  toTimeZoneLabel,
} from '../_fixtures/day-and-time/time-zone-choices';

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

  it.each(['UTC', 'Etc/UTC', 'GMT', 'Etc/GMT', 'Zulu', 'Etc/Greenwich'])(
    'turns %s into UTC',
    timeZone => {
      expect(toPrimaryTimeZone(timeZone)).toBe('UTC');
    }
  );

  it('does not know a name that is not a time zone', () => {
    expect(isKnownTimeZone('Mars/Olympus_Mons')).toBe(false);
  });

  it('accepts Etc/UTC in a save request and stores it as UTC', () => {
    const request = {
      dayStartsAt: '04:00',
      timeZoneMode: 'fixed',
      timeZone: 'Etc/UTC',
      firstDayOfWeek: 'monday',
    };

    expect(saveDayAndTimeRequestSchema.parse(request).timeZone).toBe('UTC');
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
    const timeZones = listTimeZoneChoices('2026-12-14T12:00:00Z').map(choice => choice.timeZone);

    expect(timeZones).toEqual(expect.arrayContaining(['Asia/Kolkata', 'Europe/Kyiv']));
    expect(timeZones).not.toContain('Asia/Calcutta');
    expect(timeZones).not.toContain('Europe/Kiev');
  });

  it('offers no alias of another choice', () => {
    const timeZones = listTimeZoneChoices('2026-12-14T12:00:00Z').map(choice => choice.timeZone);
    const primaryTimeZones = timeZones.map(toPrimaryTimeZone);

    expect(primaryTimeZones).toEqual(timeZones);
  });

  it('offers UTC first among the GMT+0 choices, labeled Coordinated Universal Time', () => {
    const gmtZeroChoices = listTimeZoneChoices('2026-12-14T12:00:00Z').filter(
      choice => choice.offsetInMinutes === 0
    );

    expect(gmtZeroChoices[0]).toMatchObject({
      timeZone: 'UTC',
      label: '(GMT+0) Coordinated Universal Time',
    });
  });

  it('labels New York with GMT-5, its generic name, and its city in December', () => {
    const label = toTimeZoneLabel('America/New_York', '2026-12-14T12:00:00Z');

    expect(label).toBe('(GMT-5) Eastern Time - New York City');
  });

  it('labels New York with GMT-4 in July, during summer time', () => {
    const label = toTimeZoneLabel('America/New_York', '2026-07-14T12:00:00Z');

    expect(label).toBe('(GMT-4) Eastern Time - New York City');
  });

  it('labels Kolkata with the half-hour offset GMT+5:30', () => {
    const label = toTimeZoneLabel('Asia/Kolkata', '2026-12-14T12:00:00Z');

    expect(label).toBe('(GMT+5:30) India Time - Mumbai');
  });

  it('labels Abidjan with GMT+0', () => {
    const label = toTimeZoneLabel('Africa/Abidjan', '2026-12-14T12:00:00Z');

    expect(label).toBe('(GMT+0) Greenwich Mean Time - Abidjan');
  });

  it('sorts Los Angeles before New York, and New York before Kolkata', () => {
    const timeZones = listTimeZoneChoices('2026-12-14T12:00:00Z').map(choice => choice.timeZone);
    const order = ['America/Los_Angeles', 'America/New_York', 'Asia/Kolkata'].map(timeZone =>
      timeZones.indexOf(timeZone)
    );

    expect(order).toEqual([...order].sort((first, second) => first - second));
  });

  it('sorts zones with the same offset by label', () => {
    const labels = listTimeZoneChoices('2026-12-14T12:00:00Z')
      .map(choice => choice.label)
      .filter(label => label.startsWith('(GMT+5:30)'));

    expect(labels).toEqual(['(GMT+5:30) India Time - Colombo', '(GMT+5:30) India Time - Mumbai']);
  });

  it('leaves out Mars/Olympus_Mons, a zone the device does not know, and keeps Kolkata', () => {
    const kolkata = rawTimeZones.find(zone => zone.name === 'Asia/Kolkata');
    const zones = kolkata === undefined ? [] : [{ ...kolkata, name: 'Mars/Olympus_Mons' }, kolkata];

    const timeZones = listTimeZoneChoices('2026-12-14T12:00:00Z', zones).map(
      choice => choice.timeZone
    );

    expect(timeZones).toEqual(['Asia/Kolkata']);
  });
});

describe('time zone search', () => {
  it('finds New York by "new yo"', () => {
    expect(searchTimeZones('new yo', '2026-12-14T12:00:00Z')).toEqual(['America/New_York']);
  });

  it('finds New York by "nyork"', () => {
    expect(searchTimeZones('nyork', '2026-12-14T12:00:00Z')).toEqual(['America/New_York']);
  });

  it('finds New York by its other city Philadelphia', () => {
    expect(searchTimeZones('philadelphia', '2026-12-14T12:00:00Z')).toEqual(['America/New_York']);
  });

  it('finds New York by the zone name Detroit in its group', () => {
    expect(searchTimeZones('detroit', '2026-12-14T12:00:00Z')).toEqual(['America/New_York']);
  });

  it('finds only UTC by "coordinated"', () => {
    expect(searchTimeZones('coordinated', '2026-12-14T12:00:00Z')).toEqual(['UTC']);
  });

  it('finds São Paulo by "sao paulo" without the accent', () => {
    expect(searchTimeZones('sao paulo', '2026-12-14T12:00:00Z')).toEqual(['America/Sao_Paulo']);
  });

  it.each(['gmt+5:30', '+5:30', '5:30', 'UTC+5:30', 'utc +5:30'])(
    'finds only the GMT+5:30 zones Colombo and Kolkata by "%s"',
    search => {
      expect(searchTimeZones(search, '2026-12-14T12:00:00Z')).toEqual([
        'Asia/Colombo',
        'Asia/Kolkata',
      ]);
    }
  );

  it.each(['-11', 'gmt-11', 'UTC-11'])(
    'finds only the GMT-11 zones Midway, Pago Pago, and Niue by "%s"',
    search => {
      expect(searchTimeZones(search, '2026-12-14T12:00:00Z')).toEqual([
        'Pacific/Midway',
        'Pacific/Pago_Pago',
        'Pacific/Niue',
      ]);
    }
  );

  it.each(['-5', 'gmt-5', 'utc-5', 'GMT-5'])(
    'finds only GMT-5 zones in December, including New York and Lima, by "%s"',
    search => {
      const labels = searchTimeZoneLabels(search, '2026-12-14T12:00:00Z');
      const timeZones = searchTimeZones(search, '2026-12-14T12:00:00Z');

      expect(labels.filter(label => !label.startsWith('(GMT-5) '))).toEqual([]);
      expect(timeZones).toEqual(expect.arrayContaining(['America/New_York', 'America/Lima']));
    }
  );

  it.each(['UTC', 'utc', 'GMT', 'gmt', 'gmt+0', 'utc-0'])(
    'finds only GMT+0 zones in December, including UTC, Abidjan, and London, by "%s"',
    search => {
      const labels = searchTimeZoneLabels(search, '2026-12-14T12:00:00Z');
      const timeZones = searchTimeZones(search, '2026-12-14T12:00:00Z');

      expect(labels.filter(label => !label.startsWith('(GMT+0) '))).toEqual([]);
      expect(timeZones).toEqual(expect.arrayContaining(['UTC', 'Africa/Abidjan', 'Europe/London']));
    }
  );

  it('finds only the GMT+5 zones, not GMT+5:30 or GMT+5:45, by "+5"', () => {
    const timeZones = searchTimeZones('+5', '2026-12-14T12:00:00Z');

    expect(timeZones).toContain('Asia/Karachi');
    expect(timeZones).not.toContain('Asia/Kolkata');
    expect(timeZones).not.toContain('Asia/Kathmandu');
  });

  it('finds nothing by "+13:15", an offset no zone has', () => {
    expect(searchTimeZones('+13:15', '2026-12-14T12:00:00Z')).toEqual([]);
  });

  it('finds nothing by "xyzzy"', () => {
    expect(searchTimeZones('xyzzy', '2026-12-14T12:00:00Z')).toEqual([]);
  });

  it('keeps every listed zone, in order, for a search of only spaces', () => {
    const timeZones = searchTimeZones('  ', '2026-12-14T12:00:00Z');
    const listed = listTimeZoneChoices('2026-12-14T12:00:00Z').map(choice => choice.timeZone);

    expect(timeZones).toEqual(listed);
  });

  it('finds nothing by "ork city", whose first letter only appears inside words', () => {
    expect(searchTimeZones('ork city', '2026-12-14T12:00:00Z')).toEqual([]);
  });
});
