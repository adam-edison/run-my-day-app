import { describe, expect, it } from 'vitest';

import type { DayAndTimeHistory } from '../../src/day-and-time/day-and-time.domain';
import { toDayStart } from '../../src/day-and-time/user-date.helpers';

describe('the start of the current day', () => {
  it('keeps the 4:00 start of Tuesday after "day starts at" changes to 6:00 at Tuesday 14:00', () => {
    const history: DayAndTimeHistory = [
      {
        effectiveFrom: '2026-12-01T00:00:00.000Z',
        dayStartsAt: '04:00',
        timeZoneMode: 'fixed',
        timeZone: 'America/New_York',
        firstDayOfWeek: 'monday',
      },
      {
        effectiveFrom: '2026-12-15T19:00:00.000Z',
        dayStartsAt: '06:00',
        timeZoneMode: 'fixed',
        timeZone: 'America/New_York',
        firstDayOfWeek: 'monday',
      },
    ];

    const tuesday = toDayStart(history, '2026-12-15T20:00:00.000Z');
    const wednesday = toDayStart(history, '2026-12-16T20:00:00.000Z');

    expect(tuesday.toString()).toBe('2026-12-15T09:00:00Z');
    expect(wednesday.toString()).toBe('2026-12-16T11:00:00Z');
  });

  it('keeps the start of Tuesday in New York after a landing in Los Angeles', () => {
    const history: DayAndTimeHistory = [
      {
        effectiveFrom: '2026-12-01T00:00:00.000Z',
        dayStartsAt: '04:00',
        timeZoneMode: 'automatic',
        timeZone: 'America/New_York',
        firstDayOfWeek: 'monday',
      },
      {
        effectiveFrom: '2026-12-16T03:00:00.000Z',
        dayStartsAt: '04:00',
        timeZoneMode: 'automatic',
        timeZone: 'America/Los_Angeles',
        firstDayOfWeek: 'monday',
      },
    ];

    const dayStart = toDayStart(history, '2026-12-16T04:00:00.000Z');

    expect(dayStart.toString()).toBe('2026-12-15T09:00:00Z');
  });

  it('starts the day at the change when an earlier "day starts at" begins it at once', () => {
    const history: DayAndTimeHistory = [
      {
        effectiveFrom: '2026-12-01T00:00:00.000Z',
        dayStartsAt: '04:00',
        timeZoneMode: 'fixed',
        timeZone: 'UTC',
        firstDayOfWeek: 'monday',
      },
      {
        effectiveFrom: '2026-12-15T02:00:00.000Z',
        dayStartsAt: '01:00',
        timeZoneMode: 'fixed',
        timeZone: 'UTC',
        firstDayOfWeek: 'monday',
      },
    ];

    const dayStart = toDayStart(history, '2026-12-15T03:00:00.000Z');

    expect(dayStart.toString()).toBe('2026-12-15T02:00:00Z');
  });
});
