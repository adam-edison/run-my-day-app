import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toTaskWithSteps } from '../_fixtures/announcement/announced-run';
import { toTestBlock } from '../_fixtures/block/test-block';
import {
  CalendarDay,
  toCalendarRead,
  toEntries,
  toViewOf,
} from '../_fixtures/block-run/calendar-day';
import { toTimedEvent } from '../_fixtures/block-run/timed-events';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the announcements of a block with nothing to run', () => {
  it('says the name of a block with nothing to run, and then the free time', async () => {
    const day = new CalendarDay(
      {
        blocks: [toTestBlock('Morning'), toTestBlock('Work')],
        calendarRead: toCalendarRead([
          toTimedEvent('first', 'Morning', ['07:00', '07:30']),
          toTimedEvent('second', 'Work', ['08:00', '09:00']),
        ]),
      },
      'UTC'
    );
    await day.openAt('06:59');
    const listener = day.listen({ announcesFreeTime: true });

    await day.playUntil('07:45');

    expect(listener.readHeard()).toEqual([
      '07:00:00 Morning',
      '07:00:01 Free time until 08:00, then Work',
    ]);
    day.close();
  });

  it('says only the free time when the block with nothing to run does not announce its start', async () => {
    const day = new CalendarDay(
      {
        blocks: [toTestBlock('Morning', { announcesStart: false })],
        calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '07:30'])]),
      },
      'UTC'
    );
    await day.openAt('06:59');
    const listener = day.listen({ announcesFreeTime: true });

    await day.playUntil('07:45');

    expect(listener.readHeard()).toEqual(['07:00:00 Free time for the rest of the day']);
    day.close();
  });

  it('says the name once when you open the app during a block with nothing to run', async () => {
    const day = new CalendarDay(
      {
        blocks: [toTestBlock('Morning')],
        calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '07:30'])]),
      },
      'UTC'
    );
    await day.openAt('07:05');
    const listener = day.listen({ announcesFreeTime: true });
    await day.playUntil('07:10');
    day.close();
    await day.openAt('07:15');
    const listenerAfterReopening = day.listen({ announcesFreeTime: true });

    await day.playUntil('07:20');

    expect(listener.readHeard()).toEqual([
      '07:05:00 Morning',
      '07:05:01 Free time for the rest of the day',
    ]);
    expect(listenerAfterReopening.readHeard()).toEqual([]);
    day.close();
  });

  it('says the block again when it gets work after an empty start', async () => {
    const mirror = toTaskWithSteps('Wipe mirror', [{ title: 'Wipe mirror', estimateSeconds: 60 }]);
    const home = toViewOf('Home', ['Wipe']);
    const day = new CalendarDay(
      {
        taskViews: [home],
        blocks: [toTestBlock('Morning', { entries: toEntries([home]), announcesWarning: false })],
        calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '07:30'])]),
      },
      'UTC'
    );
    await day.openAt('06:59');
    const listener = day.listen({ announcesFreeTime: true });
    await day.playUntil('07:22');

    await day.change({ tasks: [mirror] });
    await day.playUntil('07:25');

    expect(listener.readHeard()).toEqual([
      '07:00:00 Morning',
      '07:00:01 Free time for the rest of the day',
      '07:22:00 Morning',
      '07:22:01 Wipe mirror',
      '07:23:00 Morning ended',
      '07:23:01 Free time for the rest of the day',
    ]);
    day.close();
  });
});
