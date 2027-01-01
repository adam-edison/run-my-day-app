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
import { toRoutine } from '../_fixtures/routine-editor/ready-routine-editor';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the settings of the announcements of a block', () => {
  it.each([
    {
      setting: 'announcesStart',
      heard: [
        'Morning is overbooked by 5 minutes',
        'Home',
        'Dishes',
        'Morning ends in 5 minutes',
        'Morning ended',
      ],
    },
    {
      setting: 'announcesOverbooked',
      heard: ['Morning', 'Home', 'Dishes', 'Morning ends in 5 minutes', 'Morning ended'],
    },
    {
      setting: 'announcesWarning',
      heard: ['Morning', 'Morning is overbooked by 5 minutes', 'Home', 'Dishes', 'Morning ended'],
    },
    {
      setting: 'announcesEnd',
      heard: [
        'Morning',
        'Morning is overbooked by 5 minutes',
        'Home',
        'Dishes',
        'Morning ends in 5 minutes',
      ],
    },
  ])('leaves out only the announcement that is off: $setting', async ({ setting, heard }) => {
    const dishes = toTaskWithSteps('Dishes', [{ title: 'Dishes', estimateSeconds: 1200 }]);
    const home = toRoutine('Home', [dishes]);
    const day = new CalendarDay({
      tasks: [dishes],
      routines: [home],
      blocks: [toTestBlock('Morning', { entries: toEntries([home]), [setting]: false })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '07:15'])]),
    });
    await day.openAt('06:59');
    const listener = day.listen();

    await day.playUntil('07:20');

    const texts = listener.readHeard().map(line => line.slice(9));
    expect(texts).toEqual(heard);
    day.close();
  });

  it('keeps the settings that the block had when it started', async () => {
    const dishes = toTaskWithSteps('Dishes', [{ title: 'Dishes', estimateSeconds: 1200 }]);
    const home = toViewOf('Home', ['Dishes']);
    const morning = toTestBlock('Morning', { entries: toEntries([home]) });
    const day = new CalendarDay({
      tasks: [dishes],
      taskViews: [home],
      blocks: [morning],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '07:20'])]),
    });
    await day.openAt('06:59');
    const listener = day.listen();
    await day.playUntil('07:05');

    await day.change({ blocks: [{ ...morning, announcesWarning: false, announcesEnd: false }] });
    await day.playUntil('07:25');

    expect(listener.readHeard()).toEqual([
      '07:00:00 Morning',
      '07:00:01 Dishes',
      '07:15:00 Morning ends in 5 minutes',
      '07:20:00 Morning ended',
    ]);
    day.close();
  });

  it('says that the block is overbooked only the first time that the block starts', async () => {
    const shower = toTaskWithSteps('Shower', [{ title: 'Shower', estimateSeconds: 1800 }]);
    const report = toTaskWithSteps('Report', [{ title: 'Report', estimateSeconds: 1800 }]);
    const home = toRoutine('Home', [shower, report]);
    const day = new CalendarDay({
      tasks: [shower],
      routines: [home],
      blocks: [toTestBlock('Morning', { entries: toEntries([home]), announcesWarning: false })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '07:20'])]),
    });
    await day.openAt('06:59');
    const listener = day.listen();
    await day.playUntil('07:05');
    await day.send({ type: 'doneConfirmed' });
    await day.playUntil('07:10');

    await day.change({ tasks: [report] });
    await day.playUntil('07:11');

    expect(listener.readHeard()).toEqual([
      '07:00:00 Morning',
      '07:00:01 Morning is overbooked by 10 minutes',
      '07:00:03 Home',
      '07:00:04 Shower',
      '07:05:00 Morning ended',
      '07:05:01 Home complete',
      '07:10:00 Morning',
      '07:10:01 Home',
      '07:10:03 Report',
    ]);
    day.close();
  });
});
