import { describe, expect, it } from 'vitest';

import { toDayAndTimeHistory } from '../../src/day-and-time/day-and-time';
import { toCalendarLastReadText } from '../../src/calendar/calendar-last-read.helpers';

describe('calendar last read text', () => {
  it('shows not read yet when there is no read', () => {
    const history = toDayAndTimeHistory([], 'UTC');

    const text = toCalendarLastReadText({
      lastReadAt: null,
      history,
      now: '2026-12-18T10:42:00Z',
    });

    expect(text).toBe('Not read yet');
  });

  it('shows the time for a read today', () => {
    const history = toDayAndTimeHistory([], 'UTC');

    const text = toCalendarLastReadText({
      lastReadAt: '2026-12-18T10:42:00Z',
      history,
      now: '2026-12-18T11:00:00Z',
    });

    expect(text).toBe('Last read at 10:42');
  });

  it('shows the date and time for a read on an earlier day', () => {
    const history = toDayAndTimeHistory([], 'UTC');

    const text = toCalendarLastReadText({
      lastReadAt: '2026-12-17T10:42:00Z',
      history,
      now: '2026-12-18T11:00:00Z',
    });

    expect(text).toBe('Last read Dec 17 at 10:42');
  });

  it('uses the user time zone', () => {
    const history = toDayAndTimeHistory(
      [
        {
          effectiveFrom: '2026-01-01T00:00:00Z',
          dayStartsAt: '04:00',
          timeZoneMode: 'fixed',
          timeZone: 'America/New_York',
          firstDayOfWeek: 'monday',
        },
      ],
      'UTC'
    );

    const text = toCalendarLastReadText({
      lastReadAt: '2026-12-18T03:30:00Z',
      history,
      now: '2026-12-18T05:00:00Z',
    });

    expect(text).toBe('Last read Dec 17 at 22:30');
  });
});
