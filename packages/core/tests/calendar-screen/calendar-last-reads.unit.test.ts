import { describe, expect, it } from 'vitest';

import type { CalendarStatus } from '../../src/calendar/calendar';
import { toStatusWithLastReads } from '../../src/calendar-screen/calendar-screen';

describe('last read of each blocks calendar', () => {
  it('shows the newer time of each calendar, and keeps the time of one that was not read', () => {
    const status: CalendarStatus = {
      state: 'connected',
      daysAhead: 2,
      calendars: [],
      blocksCalendars: [
        { id: 'family', name: 'Family', lastReadAt: '2026-12-18T10:42:00.000Z' },
        { id: 'workouts', name: 'Workouts', lastReadAt: '2026-12-18T10:42:00.000Z' },
        { id: 'work', name: 'Work', lastReadAt: null },
      ],
    };

    const shown = toStatusWithLastReads(status, [
      { id: 'family', lastReadAt: '2026-12-18T10:47:00.000Z' },
      { id: 'workouts', lastReadAt: '2026-12-18T10:40:00.000Z' },
      { id: 'work', lastReadAt: '2026-12-18T10:47:00.000Z' },
      { id: 'removed', lastReadAt: '2026-12-18T10:47:00.000Z' },
    ]);

    expect(shown).toMatchObject({
      blocksCalendars: [
        { id: 'family', lastReadAt: '2026-12-18T10:47:00.000Z' },
        { id: 'workouts', lastReadAt: '2026-12-18T10:42:00.000Z' },
        { id: 'work', lastReadAt: '2026-12-18T10:47:00.000Z' },
      ],
    });
  });
});
