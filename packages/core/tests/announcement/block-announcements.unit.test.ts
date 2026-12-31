import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toTaskWithSteps } from '../_fixtures/announcement/announced-run';
import { toMorningDay } from '../_fixtures/announcement/morning-day';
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

describe('the announcements during a block', () => {
  it('says the block, the routine, each step, the warning, and the end of the block', async () => {
    const shower = toTaskWithSteps('Shower', [{ title: 'Shower', estimateSeconds: 300 }]);
    const dishes = toTaskWithSteps('Dishes', [{ title: 'Dishes', estimateSeconds: 600 }]);
    const routine = toRoutine('Morning routine', [shower]);
    const home = toViewOf('Home', ['Dishes']);
    const day = new CalendarDay({
      tasks: [shower, dishes],
      routines: [routine],
      taskViews: [home],
      blocks: [toTestBlock('Morning', { entries: toEntries([routine, home]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '07:15'])]),
    });
    await day.openAt('06:59');
    const listener = day.listen();

    await day.playUntil('07:20');

    expect(day.now).toBe('nothing runs');
    expect(listener.readHeard()).toEqual([
      '07:00:00 Morning',
      '07:00:01 Morning routine',
      '07:00:03 Shower',
      '07:05:00 Morning routine complete',
      '07:05:01 Dishes',
      '07:10:00 Morning ends in 5 minutes',
      '07:15:00 Morning ended',
    ]);
    day.close();
  });

  it('says the block and the first step when the app starts the block 2 seconds late', async () => {
    const dishes = toTaskWithSteps('Dishes', [{ title: 'Dishes', estimateSeconds: 600 }]);
    const home = toViewOf('Home', ['Dishes']);
    const day = new CalendarDay({
      tasks: [dishes],
      taskViews: [home],
      blocks: [toTestBlock('Morning', { entries: toEntries([home]) })],
    });
    await day.openAt('06:59');
    const listener = day.listen();
    await day.playUntil('07:00:02');

    await day.changeEvents([toTimedEvent('event', 'Morning', ['07:00', '07:15'])]);

    await day.playUntil('07:00:04');

    expect(listener.readHeard()).toEqual(['07:00:02 Morning', '07:00:03 Dishes']);
    day.close();
  });

  it('says the block when you open the app 20 seconds after its start', async () => {
    const day = toMorningDay(['07:00', '07:30'], 300);
    await day.openAt('07:00:20');
    const listener = day.listen();

    await day.playUntil('07:01');

    expect(listener.readHeard()).toEqual(['07:00:20 Morning']);
    day.close();
  });

  it('plans no step after the end of the block', async () => {
    const shower = toTaskWithSteps('Shower', [{ title: 'Shower', estimateSeconds: 600 }]);
    const dishes = toTaskWithSteps('Dishes', [{ title: 'Dishes', estimateSeconds: 600 }]);
    const home = toViewOf('Home', ['Shower', 'Dishes']);
    const day = new CalendarDay({
      tasks: [shower, dishes],
      taskViews: [home],
      blocks: [toTestBlock('Morning', { entries: toEntries([home]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '07:05'])]),
    });
    await day.openAt('06:59');
    const listener = day.listen();

    await day.playUntil('07:01');

    expect(day.stepsAhead).toEqual(['Shower', 'Dishes']);
    expect(listener.readPlanned()).toEqual([
      '07:00:00 Morning',
      '07:00:01 Morning is overbooked by 15 minutes',
      '07:00:03 Shower',
      '07:00:04 Morning ends in 5 minutes',
      '07:05:00 Morning ended',
    ]);
    day.close();
  });

  it('plans no step of your own routine after the start of a block', async () => {
    const shower = toTaskWithSteps('Shower', [{ title: 'Shower', estimateSeconds: 600 }]);
    const dishes = toTaskWithSteps('Dishes', [{ title: 'Dishes', estimateSeconds: 600 }]);
    const report = toTaskWithSteps('Report', [{ title: 'Report', estimateSeconds: 600 }]);
    const routine = toRoutine('Cleaning', [shower, dishes]);
    const work = toViewOf('Work view', ['Report']);
    const day = new CalendarDay({
      tasks: [shower, dishes, report],
      routines: [routine],
      taskViews: [work],
      blocks: [toTestBlock('Work', { entries: toEntries([work]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Work', ['07:05', '07:30'])]),
    });
    await day.openAt('07:00');
    const listener = day.listen();
    await day.startRoutine(routine.id);

    const planned = listener.readPlanned();
    await day.playUntil('07:06');

    expect(planned).toEqual(['07:00:00 Cleaning', '07:00:01 Shower']);
    expect(listener.readHeard()).toEqual([
      '07:00:00 Cleaning',
      '07:00:01 Shower',
      '07:05:00 Work',
      '07:05:01 Report',
    ]);
    day.close();
  });

  it('says "Resuming" before a step that an earlier block stopped', async () => {
    const draft = toTaskWithSteps('Draft', [{ title: 'Draft', estimateSeconds: 1800 }]);
    const work = toViewOf('Work view', ['Draft']);
    const day = new CalendarDay(
      {
        tasks: [draft],
        taskViews: [work],
        blocks: [toTestBlock('Work', { entries: toEntries([work]) })],
        calendarRead: toCalendarRead([
          toTimedEvent('first', 'Work', ['07:00', '07:12']),
          toTimedEvent('second', 'Work', ['08:00', '08:30']),
        ]),
      },
      'UTC'
    );
    await day.openAt('06:59');
    const listener = day.listen();

    await day.playUntil('08:01');

    expect(listener.readHeard()).toEqual([
      '07:00:00 Work',
      '07:00:01 Work is overbooked by 18 minutes',
      '07:00:03 Draft',
      '07:07:00 Work ends in 5 minutes',
      '07:12:00 Work ended',
      '08:00:00 Work',
      '08:00:01 Resuming Draft',
      '08:00:03 Draft',
    ]);
    day.close();
  });

  it('does not repeat the step that runs when you open the app again', async () => {
    const dishes = toTaskWithSteps('Dishes', [{ title: 'Dishes', estimateSeconds: 600 }]);
    const home = toViewOf('Home', ['Dishes']);
    const day = new CalendarDay({
      tasks: [dishes],
      taskViews: [home],
      blocks: [toTestBlock('Morning', { entries: toEntries([home]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '07:15'])]),
    });
    await day.openAt('07:00');
    await day.playUntil('07:03');
    day.close();

    await day.openAt('07:04');
    const listener = day.listen();
    await day.playUntil('07:05');

    expect(day.now).toBe('Morning: Dishes, running');
    expect(listener.readHeard()).toEqual([]);
    day.close();
  });
});
