import { describe, expect, it } from 'vitest';

import type { DayAndTimeHistory } from '../../src/day-and-time/day-and-time.domain';
import { toDueStatus } from '../../src/task/due-status.helpers';

describe('due status', () => {
  it('keeps "due Thu" due today at 1:00 on calendar Friday when the day starts at 4:00', () => {
    const history: DayAndTimeHistory = [
      {
        effectiveFrom: '2026-12-01T00:00:00.000Z',
        dayStartsAt: '04:00',
        timeZoneMode: 'automatic',
        timeZone: 'America/New_York',
        firstDayOfWeek: 'monday',
      },
    ];

    const status = toDueStatus({
      due: { date: '2026-12-17', time: null, isOptional: false },
      history,
      now: '2026-12-18T06:00:00.000Z',
    });

    expect(status).toBe('dueToday');
  });

  it('makes "due Fri" due later at 1:00 on calendar Friday when the day starts at 4:00', () => {
    const history: DayAndTimeHistory = [
      {
        effectiveFrom: '2026-12-01T00:00:00.000Z',
        dayStartsAt: '04:00',
        timeZoneMode: 'automatic',
        timeZone: 'America/New_York',
        firstDayOfWeek: 'monday',
      },
    ];

    const status = toDueStatus({
      due: { date: '2026-12-18', time: null, isOptional: false },
      history,
      now: '2026-12-18T06:00:00.000Z',
    });

    expect(status).toBe('dueLater');
  });

  it('makes "due Fri 02:00" due today at 1:00 on calendar Friday, one hour by the clock', () => {
    const history: DayAndTimeHistory = [
      {
        effectiveFrom: '2026-12-01T00:00:00.000Z',
        dayStartsAt: '04:00',
        timeZoneMode: 'automatic',
        timeZone: 'America/New_York',
        firstDayOfWeek: 'monday',
      },
    ];

    const status = toDueStatus({
      due: { date: '2026-12-18', time: '02:00', isOptional: false },
      history,
      now: '2026-12-18T06:00:00.000Z',
    });

    expect(status).toBe('dueToday');
  });

  it('makes "due Fri 02:00" overdue at 02:00 on calendar Friday', () => {
    const history: DayAndTimeHistory = [
      {
        effectiveFrom: '2026-12-01T00:00:00.000Z',
        dayStartsAt: '04:00',
        timeZoneMode: 'automatic',
        timeZone: 'America/New_York',
        firstDayOfWeek: 'monday',
      },
    ];

    const status = toDueStatus({
      due: { date: '2026-12-18', time: '02:00', isOptional: false },
      history,
      now: '2026-12-18T07:00:00.000Z',
    });

    expect(status).toBe('overdue');
  });

  it('makes "due Thu" overdue when the day starts at 4:00 on calendar Friday', () => {
    const history: DayAndTimeHistory = [
      {
        effectiveFrom: '2026-12-01T00:00:00.000Z',
        dayStartsAt: '04:00',
        timeZoneMode: 'automatic',
        timeZone: 'America/New_York',
        firstDayOfWeek: 'monday',
      },
    ];

    const before = toDueStatus({
      due: { date: '2026-12-17', time: null, isOptional: false },
      history,
      now: '2026-12-18T08:59:59.000Z',
    });
    const after = toDueStatus({
      due: { date: '2026-12-17', time: null, isOptional: false },
      history,
      now: '2026-12-18T09:00:00.000Z',
    });

    expect([before, after]).toEqual(['dueToday', 'overdue']);
  });

  it('makes "due Sat 10:00" due later on Friday afternoon', () => {
    const history: DayAndTimeHistory = [
      {
        effectiveFrom: '2026-12-01T00:00:00.000Z',
        dayStartsAt: '04:00',
        timeZoneMode: 'automatic',
        timeZone: 'America/New_York',
        firstDayOfWeek: 'monday',
      },
    ];

    const status = toDueStatus({
      due: { date: '2026-12-19', time: '10:00', isOptional: false },
      history,
      now: '2026-12-18T20:00:00.000Z',
    });

    expect(status).toBe('dueLater');
  });
});
