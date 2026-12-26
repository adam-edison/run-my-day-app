import { describe, expect, it } from 'vitest';

import { readDayPage } from '../_fixtures/day-timeline/utc-day';

describe('the days of the whole day', () => {
  it.each([
    [-1, 'Yesterday, Dec 22', 'Nothing is planned on this day.'],
    [0, 'Today, Dec 23', 'Nothing is planned today.'],
    [1, 'Tomorrow, Dec 24', 'Nothing is planned on this day.'],
    [2, 'Friday, Dec 25', 'Nothing is planned on this day.'],
  ])('names the day %i days from today "%s"', (daysFromToday, title, emptyText) => {
    const page = readDayPage({ now: '2026-12-23T12:00', events: [] }, daysFromToday);

    expect([page.title, page.emptyText]).toEqual([title, emptyText]);
  });

  it('stops at the first and the last day that the calendar read covers', () => {
    const day = {
      now: '2026-12-23T12:00',
      lastReadAt: '2026-12-23T11:00:00.000Z',
      daysAhead: 3,
      events: [],
    };

    const arrows = [-2, -1, 2, 3].map(daysFromToday => {
      const { hasPreviousDay, hasNextDay } = readDayPage(day, daysFromToday);
      return [daysFromToday, hasPreviousDay, hasNextDay];
    });

    expect(arrows).toEqual([
      [-2, false, true],
      [-1, true, true],
      [2, true, true],
      [3, true, false],
    ]);
  });

  it('goes back from today to the days of a read that is a week old, and not forward', () => {
    const { hasPreviousDay, hasNextDay } = readDayPage({
      now: '2026-12-23T12:00',
      lastReadAt: '2026-12-16T11:00:00.000Z',
      events: [],
    });

    expect([hasPreviousDay, hasNextDay]).toEqual([true, false]);
  });
});
