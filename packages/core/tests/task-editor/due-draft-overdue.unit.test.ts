import { describe, expect, it } from 'vitest';

import { isDraftOverdue } from '../../src/task-editor/task-editor-details.helpers';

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

    expect(
      isDraftOverdue(
        { due: { date: '2026-12-17', time: '08:00', isOptional: false }, status: 'ready' },
        moment
      )
    ).toBe(true);
    expect(
      isDraftOverdue(
        { due: { date: '2026-12-17', time: '', isOptional: false }, status: 'ready' },
        moment
      )
    ).toBe(false);
    expect(
      isDraftOverdue({ due: { date: '', time: '', isOptional: false }, status: 'ready' }, moment)
    ).toBe(false);
    expect(
      isDraftOverdue(
        { due: { date: '2026-12-17', time: '8', isOptional: false }, status: 'ready' },
        moment
      )
    ).toBe(false);
  });

  it('makes a draft due Wed without a time overdue on Thursday', () => {
    const moment = {
      dayAndTimeHistory: [],
      deviceTimeZone: 'America/New_York',
      now: '2026-12-17T14:00:00.000Z',
    };

    expect(
      isDraftOverdue(
        { due: { date: '2026-12-16', time: '', isOptional: false }, status: 'ready' },
        moment
      )
    ).toBe(true);
  });

  it('never makes a Done, Canceled, or Archived task overdue, and makes it overdue again when it goes back to Ready', () => {
    const moment = {
      dayAndTimeHistory: [],
      deviceTimeZone: 'America/New_York',
      now: '2026-12-22T14:00:00.000Z',
    };
    const due = { date: '2026-12-21', time: '', isOptional: false };

    expect(isDraftOverdue({ due, status: 'done' }, moment)).toBe(false);
    expect(isDraftOverdue({ due, status: 'canceled' }, moment)).toBe(false);
    expect(isDraftOverdue({ due, status: 'archived' }, moment)).toBe(false);
    expect(isDraftOverdue({ due, status: 'ready' }, moment)).toBe(true);
  });
});
