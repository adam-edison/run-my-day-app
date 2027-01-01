import { describe, expect, it } from 'vitest';

import { toDayPage } from '../../src/day-timeline/day-timeline';

describe('a day with a blocks calendar that was never read', () => {
  it('says that today could not be loaded while one blocks calendar was never read', () => {
    const { rows, readState } = toDayPage({
      calendarRead: {
        events: [],
        lastReadAt: null,
        blocksCalendarReads: [
          { id: 'family', lastReadAt: '2026-12-23T08:00:00.000Z' },
          { id: 'workouts', lastReadAt: null },
        ],
        daysAhead: 2,
      },
      dayAndTimeHistory: [],
      deviceTimeZone: 'UTC',
      now: '2026-12-23T12:00:00.000Z',
      isRunGoing: true,
      dayRead: { date: '2026-12-23', events: null, hasFailed: true },
      daysFromToday: 0,
      blocks: [],
      routines: [],
      tasks: [],
      taskViews: [],
      labels: [],
      skippedTasks: [],
      blocksOnNow: [],
    });

    expect(rows).toEqual([]);
    expect(readState).toBe('failed');
  });
});
