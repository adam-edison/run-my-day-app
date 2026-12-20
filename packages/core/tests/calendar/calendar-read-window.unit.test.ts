import { describe, expect, it } from 'vitest';

import { toCalendarReadWindow } from '../../src/calendar/calendar-read-window.helpers';

describe('calendar read window', () => {
  it('uses 48 hours back and 2 days ahead by default', () => {
    const window = toCalendarReadWindow({
      now: '2026-12-18T10:42:00Z',
      timeZone: 'UTC',
    });

    expect(window).toEqual({
      timeMin: '2026-12-16T10:42:00Z',
      timeMax: '2026-12-20T10:42:00Z',
    });
  });

  it('uses 48 hours back and 2 days ahead', () => {
    const window = toCalendarReadWindow({
      now: '2026-12-18T10:42:00Z',
      timeZone: 'UTC',
      daysAhead: 2,
    });

    expect(window).toEqual({
      timeMin: '2026-12-16T10:42:00Z',
      timeMax: '2026-12-20T10:42:00Z',
    });
  });

  it('uses 48 hours back and 90 days ahead', () => {
    const window = toCalendarReadWindow({
      now: '2026-12-18T10:42:00Z',
      timeZone: 'UTC',
      daysAhead: 90,
    });

    expect(window).toEqual({
      timeMin: '2026-12-16T10:42:00Z',
      timeMax: '2027-03-18T10:42:00Z',
    });
  });

  it('refuses 1 day ahead', () => {
    expect(() =>
      toCalendarReadWindow({ now: '2026-12-18T10:42:00Z', timeZone: 'UTC', daysAhead: 1 })
    ).toThrow('The number of days ahead must be a whole number from 2 to 90.');
  });

  it('refuses 91 days ahead', () => {
    expect(() =>
      toCalendarReadWindow({ now: '2026-12-18T10:42:00Z', timeZone: 'UTC', daysAhead: 91 })
    ).toThrow('The number of days ahead must be a whole number from 2 to 90.');
  });

  it('refuses a non-integer number of days ahead', () => {
    expect(() =>
      toCalendarReadWindow({ now: '2026-12-18T10:42:00Z', timeZone: 'UTC', daysAhead: 2.5 })
    ).toThrow('The number of days ahead must be a whole number from 2 to 90.');
  });

  it('counts days ahead in the user time zone across daylight saving time', () => {
    const window = toCalendarReadWindow({
      now: '2026-03-07T18:00:00Z',
      timeZone: 'America/New_York',
      daysAhead: 2,
    });

    expect(window).toEqual({
      timeMin: '2026-03-05T18:00:00Z',
      timeMax: '2026-03-09T17:00:00Z',
    });
  });
});
