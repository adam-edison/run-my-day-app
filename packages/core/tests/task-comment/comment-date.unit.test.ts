import { describe, expect, it } from 'vitest';

import type { DayAndTimeHistory } from '../../src/day-and-time/day-and-time';
import { toCommentDateText } from '../../src/task-comment/task-comment';

describe('comment date', () => {
  it('dates a comment by its day in the time zone of the day and time settings', () => {
    const history: DayAndTimeHistory = [
      {
        effectiveFrom: '1970-01-01T00:00:00.000Z',
        dayStartsAt: '00:00',
        timeZoneMode: 'fixed',
        timeZone: 'America/New_York',
        firstDayOfWeek: 'monday',
      },
    ];

    expect(toCommentDateText(history, '2026-12-15T03:00:00.000Z', '2026-12-15')).toBe('14 Dec');
  });

  it('adds the year to a comment from an earlier year', () => {
    const history: DayAndTimeHistory = [
      {
        effectiveFrom: '1970-01-01T00:00:00.000Z',
        dayStartsAt: '00:00',
        timeZoneMode: 'fixed',
        timeZone: 'UTC',
        firstDayOfWeek: 'monday',
      },
    ];

    expect(toCommentDateText(history, '2025-11-03T15:00:00.000Z', '2026-12-15')).toBe('3 Nov 2025');
  });
});
