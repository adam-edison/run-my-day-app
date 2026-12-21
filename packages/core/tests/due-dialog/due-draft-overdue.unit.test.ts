import { describe, expect, it } from 'vitest';

import { isDraftOverdue } from '../../src/due-dialog/due-dialog';

describe('overdue due draft in the task editor', () => {
  it('makes a draft due Thu 08:00 overdue at 09:00 on Thursday, but not due Thu without a time, no date, or a broken time', () => {
    const moment = {
      dayAndTimeHistory: [
        {
          effectiveFrom: '2026-12-01T00:00:00.000Z',
          dayStartsAt: '04:00',
          timeZoneMode: 'automatic' as const,
          timeZone: 'America/New_York',
          firstDayOfWeek: 'monday' as const,
        },
      ],
      deviceTimeZone: 'America/New_York',
      now: '2026-12-17T14:00:00.000Z',
    };

    expect(isDraftOverdue({ date: '2026-12-17', time: '08:00', isOptional: false }, moment)).toBe(
      true
    );
    expect(isDraftOverdue({ date: '2026-12-17', time: '', isOptional: false }, moment)).toBe(false);
    expect(isDraftOverdue({ date: '', time: '', isOptional: false }, moment)).toBe(false);
    expect(isDraftOverdue({ date: '2026-12-17', time: '8', isOptional: false }, moment)).toBe(
      false
    );
  });

  it('makes a draft due Wed without a time overdue on Thursday', () => {
    const moment = {
      dayAndTimeHistory: [],
      deviceTimeZone: 'America/New_York',
      now: '2026-12-17T14:00:00.000Z',
    };

    expect(isDraftOverdue({ date: '2026-12-16', time: '', isOptional: false }, moment)).toBe(true);
  });
});
