import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CalendarDay, toCalendarRead } from '../_fixtures/block-run/calendar-day';
import { toTimedEvent } from '../_fixtures/block-run/timed-events';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the warning about events that overlap with "Sleep" from 23:00 to 07:00', () => {
  it('shows "Morning" from 22:30 until Sleep starts at 23:00', async () => {
    const day = new CalendarDay({
      calendarRead: toCalendarRead([
        toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00']),
        toTimedEvent('morning', 'Morning', ['2026-12-29T06:30', '2026-12-29T07:30']),
      ]),
    });
    await day.openAt('22:00');
    const listener = day.listen();
    await day.playUntil('22:29');
    const before = day.message;
    await day.playUntil('22:30');
    const atWarning = day.message;

    await day.playUntil('23:00');

    expect(before).toBeNull();
    expect(atWarning).toMatchObject({ type: 'overlapping', title: 'Morning' });
    expect(day.message).toBeNull();
    expect(listener.readHeard()).toEqual([]);
    day.close();
  });

  it('does not come back after you close it, also when the app opens again at 22:50', async () => {
    const day = new CalendarDay({
      calendarRead: toCalendarRead([
        toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00']),
        toTimedEvent('morning', 'Morning', ['2026-12-29T06:30', '2026-12-29T07:30']),
      ]),
    });
    await day.openAt('22:00');
    await day.playUntil('22:35');

    await day.send({ type: 'messageClosed' });
    const afterClose = day.message;
    day.close();
    await day.openAt('22:50');

    expect(afterClose).toBeNull();
    expect(day.message).toBeNull();
    day.close();
  });

  it('shows each event, one after another', async () => {
    const day = new CalendarDay({
      calendarRead: toCalendarRead([
        toTimedEvent('evening', 'Evening', ['22:45', '23:30']),
        toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00']),
        toTimedEvent('morning', 'Morning', ['2026-12-29T06:30', '2026-12-29T07:30']),
      ]),
    });
    await day.openAt('22:00');
    await day.playUntil('22:30');
    const first = day.message;

    await day.send({ type: 'messageClosed' });

    expect(first).toMatchObject({ type: 'overlapping', title: 'Morning' });
    expect(day.message).toMatchObject({ type: 'overlapping', title: 'Evening' });
    day.close();
  });

  it('does not show for events that only touch Sleep or that last the whole day', async () => {
    const day = new CalendarDay({
      calendarRead: toCalendarRead([
        toTimedEvent('evening', 'Evening', ['22:45', '23:00']),
        toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00']),
        toTimedEvent('morning', 'Morning', ['2026-12-29T07:00', '2026-12-29T07:30']),
        {
          kind: 'allDay',
          googleEventId: 'birthday',
          title: 'Birthday',
          startDate: '2026-12-28',
          endDate: '2026-12-30',
        },
      ]),
    });
    await day.openAt('22:00');

    await day.playUntil('22:31');

    expect(day.message).toBeNull();
    day.close();
  });

  it('shows at once when you add the event at 22:45, and goes away when you delete it', async () => {
    const sleep = toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00']);
    const day = new CalendarDay({ calendarRead: toCalendarRead([sleep]) });
    await day.openAt('22:00');
    await day.playUntil('22:45');
    const before = day.message;

    await day.changeEvents([
      sleep,
      toTimedEvent('morning', 'Morning', ['2026-12-29T06:30', '2026-12-29T07:30']),
    ]);
    const added = day.message;
    await day.changeEvents([sleep]);

    expect(before).toBeNull();
    expect(added).toMatchObject({ type: 'overlapping', title: 'Morning' });
    expect(day.message).toBeNull();
    day.close();
  });

  it('shows when the app opens at 22:45', async () => {
    const day = new CalendarDay({
      calendarRead: toCalendarRead([
        toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00']),
        toTimedEvent('morning', 'Morning', ['2026-12-29T06:30', '2026-12-29T07:30']),
      ]),
    });

    await day.openAt('22:45');

    expect(day.message).toMatchObject({ type: 'overlapping', title: 'Morning' });
    day.close();
  });
});
