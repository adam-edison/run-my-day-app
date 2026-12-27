import { describe, expect, it } from 'vitest';

import { toLastRunText, withRunStart } from '../../src/routine/routine';

const dayStartsAtFour = {
  effectiveFrom: '1970-01-01T00:00:00.000Z',
  dayStartsAt: '04:00',
  timeZoneMode: 'fixed' as const,
  timeZone: 'America/New_York',
  firstDayOfWeek: 'monday' as const,
};

describe('last run of a routine', () => {
  it('shows "yesterday" at 09:00 on Dec 18 for a run that started at 01:30, before the day start of 04:00', () => {
    const text = toLastRunText('2026-12-18T06:30:00.000Z', {
      dayAndTimeHistory: [dayStartsAtFour],
      deviceTimeZone: 'UTC',
      now: '2026-12-18T14:00:00.000Z',
    });

    expect(text).toBe('yesterday');
  });

  it('shows "today" for the same run until the day starts at 04:00', () => {
    const text = toLastRunText('2026-12-18T06:30:00.000Z', {
      dayAndTimeHistory: [dayStartsAtFour],
      deviceTimeZone: 'UTC',
      now: '2026-12-18T08:59:00.000Z',
    });

    expect(text).toBe('today');
  });

  it('shows the date of an older run, with its year when it was in another year', () => {
    const moment = {
      dayAndTimeHistory: [dayStartsAtFour],
      deviceTimeZone: 'UTC',
      now: '2026-12-18T14:00:00.000Z',
    };

    expect(toLastRunText('2026-12-16T12:00:00.000Z', moment)).toBe('Dec 16');
    expect(toLastRunText('2025-12-31T17:00:00.000Z', moment)).toBe('Dec 31 2025');
  });

  it('shows "Not run yet" for a routine that never started', () => {
    const text = toLastRunText(null, {
      dayAndTimeHistory: [],
      deviceTimeZone: 'UTC',
      now: '2026-12-18T14:00:00.000Z',
    });

    expect(text).toBe('Not run yet');
  });

  it('takes a later run start, and keeps the last run when an earlier start arrives', () => {
    const routine = {
      id: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Morning routine',
      isArchived: false,
      lastRunAt: '2026-12-16T12:00:00.000Z',
      entries: [],
    };

    const later = withRunStart(routine, {
      routineId: routine.id,
      startedAt: '2026-12-17T12:00:00.000Z',
    });
    const earlier = withRunStart(routine, {
      routineId: routine.id,
      startedAt: '2026-12-15T12:00:00.000Z',
    });

    expect(later.lastRunAt).toBe('2026-12-17T12:00:00.000Z');
    expect(earlier.lastRunAt).toBe('2026-12-16T12:00:00.000Z');
  });
});
