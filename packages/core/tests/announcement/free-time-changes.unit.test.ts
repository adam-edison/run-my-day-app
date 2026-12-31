import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CalendarDay, toCalendarRead } from '../_fixtures/block-run/calendar-day';
import { toTimedEvent } from '../_fixtures/block-run/timed-events';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the free time announcement when you change your calendar', () => {
  it('says the new end at once when an event you add ends the free time sooner', async () => {
    const work = toTimedEvent('work', 'Work', ['08:00', '09:00']);
    const day = new CalendarDay(
      {
        calendarRead: toCalendarRead([toTimedEvent('first', 'Call', ['07:00', '07:15']), work]),
      },
      'UTC'
    );
    await day.openAt('06:59');
    const listener = day.listen({ announcesFreeTime: true });
    await day.playUntil('07:20');

    await day.changeEvents([toTimedEvent('dentist', 'Dentist', ['07:45', '07:50']), work]);
    await day.playUntil('07:30');

    expect(listener.readHeard()).toEqual([
      '07:15:00 Free time until 08:00, then Work',
      '07:20:00 Free time until 07:45, then Dentist',
    ]);
    day.close();
  });

  it('stays silent when a changed event leaves the end of the free time as it is', async () => {
    const first = toTimedEvent('first', 'Call', ['07:00', '07:15']);
    const work = toTimedEvent('work', 'Work', ['08:00', '09:00']);
    const day = new CalendarDay({ calendarRead: toCalendarRead([first, work]) }, 'UTC');
    await day.openAt('06:59');
    const listener = day.listen({ announcesFreeTime: true });
    await day.playUntil('07:20');

    await day.changeEvents([first, work, toTimedEvent('late', 'Dinner', ['18:00', '19:00'])]);
    await day.playUntil('07:30');

    expect(listener.readHeard()).toEqual(['07:15:00 Free time until 08:00, then Work']);
    day.close();
  });
});
