import { describe, expect, it } from 'vitest';

import type { DayAndTimeHistory } from '../../src/day-and-time/day-and-time.domain';
import { toUserDate } from '../../src/day-and-time/user-date.helpers';

describe('user date', () => {
  it('is still Thursday at 1:00 on calendar Friday when the day starts at 4:00', () => {
    const history: DayAndTimeHistory = [
      {
        effectiveFrom: '2026-12-01T00:00:00.000Z',
        dayStartsAt: '04:00',
        timeZoneMode: 'automatic',
        timeZone: 'America/New_York',
        firstDayOfWeek: 'monday',
      },
    ];

    expect(toUserDate(history, '2026-12-18T06:00:00.000Z')).toBe('2026-12-17');
  });

  it('ends Thursday and starts Friday at 4:00 on calendar Friday', () => {
    const history: DayAndTimeHistory = [
      {
        effectiveFrom: '2026-12-01T00:00:00.000Z',
        dayStartsAt: '04:00',
        timeZoneMode: 'automatic',
        timeZone: 'America/New_York',
        firstDayOfWeek: 'monday',
      },
    ];

    expect(toUserDate(history, '2026-12-18T08:59:59.000Z')).toBe('2026-12-17');
    expect(toUserDate(history, '2026-12-18T09:00:00.000Z')).toBe('2026-12-18');
  });

  it('ends Tuesday at 06:00 Wednesday after "day starts at" changes from 4:00 to 6:00 at Tuesday 14:00', () => {
    const history: DayAndTimeHistory = [
      {
        effectiveFrom: '2026-12-01T00:00:00.000Z',
        dayStartsAt: '04:00',
        timeZoneMode: 'automatic',
        timeZone: 'America/New_York',
        firstDayOfWeek: 'monday',
      },
      {
        effectiveFrom: '2026-12-15T19:00:00.000Z',
        dayStartsAt: '06:00',
        timeZoneMode: 'automatic',
        timeZone: 'America/New_York',
        firstDayOfWeek: 'monday',
      },
    ];

    expect(toUserDate(history, '2026-12-16T10:59:59.000Z')).toBe('2026-12-15');
    expect(toUserDate(history, '2026-12-16T11:00:00.000Z')).toBe('2026-12-16');
  });

  it('keeps Monday ending at 04:00 Tuesday after "day starts at" changes to 6:00 on Tuesday', () => {
    const history: DayAndTimeHistory = [
      {
        effectiveFrom: '2026-12-01T00:00:00.000Z',
        dayStartsAt: '04:00',
        timeZoneMode: 'automatic',
        timeZone: 'America/New_York',
        firstDayOfWeek: 'monday',
      },
      {
        effectiveFrom: '2026-12-15T19:00:00.000Z',
        dayStartsAt: '06:00',
        timeZoneMode: 'automatic',
        timeZone: 'America/New_York',
        firstDayOfWeek: 'monday',
      },
    ];

    expect(toUserDate(history, '2026-12-15T08:59:59.000Z')).toBe('2026-12-14');
    expect(toUserDate(history, '2026-12-15T09:00:00.000Z')).toBe('2026-12-15');
  });

  it('keeps Tuesday until 04:00 Wednesday Pacific after landing in Los Angeles at Tuesday 22:00 Eastern', () => {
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

    expect(toUserDate(history, '2026-12-16T03:00:00.000Z')).toBe('2026-12-15');
    expect(toUserDate(history, '2026-12-16T09:00:00.000Z')).toBe('2026-12-15');
    expect(toUserDate(history, '2026-12-16T11:59:59.000Z')).toBe('2026-12-15');
    expect(toUserDate(history, '2026-12-16T12:00:00.000Z')).toBe('2026-12-16');
  });

  it('makes Saturday 13 March 2027 in New York 23 hours long, from 09:00 to 08:00 UTC', () => {
    const history: DayAndTimeHistory = [
      {
        effectiveFrom: '2027-01-01T00:00:00.000Z',
        dayStartsAt: '04:00',
        timeZoneMode: 'automatic',
        timeZone: 'America/New_York',
        firstDayOfWeek: 'monday',
      },
    ];

    expect(toUserDate(history, '2027-03-13T08:59:59.000Z')).toBe('2027-03-12');
    expect(toUserDate(history, '2027-03-13T09:00:00.000Z')).toBe('2027-03-13');
    expect(toUserDate(history, '2027-03-14T07:59:59.000Z')).toBe('2027-03-13');
    expect(toUserDate(history, '2027-03-14T08:00:00.000Z')).toBe('2027-03-14');
  });

  it('makes Saturday 6 November 2027 in New York 25 hours long, from 08:00 to 09:00 UTC', () => {
    const history: DayAndTimeHistory = [
      {
        effectiveFrom: '2027-01-01T00:00:00.000Z',
        dayStartsAt: '04:00',
        timeZoneMode: 'automatic',
        timeZone: 'America/New_York',
        firstDayOfWeek: 'monday',
      },
    ];

    expect(toUserDate(history, '2027-11-06T07:59:59.000Z')).toBe('2027-11-05');
    expect(toUserDate(history, '2027-11-06T08:00:00.000Z')).toBe('2027-11-06');
    expect(toUserDate(history, '2027-11-07T08:59:59.000Z')).toBe('2027-11-06');
    expect(toUserDate(history, '2027-11-07T09:00:00.000Z')).toBe('2027-11-07');
  });

  it('keeps the default 4:00 boundary for days before the first saved change to 6:00', () => {
    const history: DayAndTimeHistory = [
      {
        effectiveFrom: '2026-12-15T19:00:00.000Z',
        dayStartsAt: '06:00',
        timeZoneMode: 'automatic',
        timeZone: 'America/New_York',
        firstDayOfWeek: 'monday',
      },
    ];

    expect(toUserDate(history, '2026-12-15T08:59:59.000Z')).toBe('2026-12-14');
    expect(toUserDate(history, '2026-12-15T09:00:00.000Z')).toBe('2026-12-15');
    expect(toUserDate(history, '2026-12-16T10:59:59.000Z')).toBe('2026-12-15');
    expect(toUserDate(history, '2026-12-16T11:00:00.000Z')).toBe('2026-12-16');
  });
});
