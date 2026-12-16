import { describe, expect, it } from 'vitest';

import { filterTimeZoneChoices } from '../../src/day-and-time/time-zone-search.helpers';
import { listTimeZoneChoices } from '../../src/day-and-time/time-zone.helpers';
import {
  toTimeZoneChange,
  toTimeZoneOptions,
} from '../../src/day-and-time-screen/time-zone-options.helpers';

const moment = '2026-12-16T12:00:00.000Z';

describe('time zone options', () => {
  it('starts with a grey row that names Etc/GMT+11 and cannot be chosen on a device at Etc/GMT+11', () => {
    const options = toTimeZoneOptions(listTimeZoneChoices(moment), 'Etc/GMT+11', moment);

    expect(options[0]).toEqual({
      timeZone: 'unlistedDeviceTimeZone',
      label: "Automatic: this device's time zone, Etc/GMT+11, is not in the list",
      offsetInMinutes: -660,
      searchTerms: ['Automatic', 'Etc/GMT+11'],
      isChoosable: false,
    });
    expect(options.slice(1).every(option => option.isChoosable)).toBe(true);
  });

  it('leaves out the choosable Automatic row on a device at Etc/GMT+11', () => {
    const options = toTimeZoneOptions(listTimeZoneChoices(moment), 'Etc/GMT+11', moment);

    expect(options.filter(option => option.timeZone === 'automatic')).toEqual([]);
  });

  it('finds the grey row by "automatic" and by "gmt-11", and leaves it out for "coordinated"', () => {
    const options = toTimeZoneOptions(listTimeZoneChoices(moment), 'Etc/GMT+11', moment);
    const greyLabel = "Automatic: this device's time zone, Etc/GMT+11, is not in the list";

    expect(filterTimeZoneChoices(options, 'automatic').map(option => option.label)).toEqual([
      greyLabel,
    ]);
    expect(filterTimeZoneChoices(options, 'gmt-11')[0]?.label).toBe(greyLabel);
    expect(filterTimeZoneChoices(options, 'coordinated').map(option => option.label)).toEqual([
      '(GMT+0) Coordinated Universal Time',
    ]);
  });

  it('starts with a choosable Automatic row that saves Automatic with UTC once the device reports Etc/UTC again', () => {
    const options = toTimeZoneOptions(listTimeZoneChoices(moment), 'Etc/UTC', moment);

    expect(options[0]).toMatchObject({
      timeZone: 'automatic',
      label: 'Automatic: (GMT+0) Coordinated Universal Time',
      isChoosable: true,
    });
    expect(options.some(option => !option.isChoosable)).toBe(false);
    expect(toTimeZoneChange('automatic', 'Etc/UTC')).toEqual({
      timeZoneMode: 'automatic',
      timeZone: 'UTC',
    });
  });
});
