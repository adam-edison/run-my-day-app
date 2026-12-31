import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toTestBlock } from '../_fixtures/block/test-block';
import {
  CalendarDay,
  toCalendarRead,
  toEntries,
  toViewOf,
} from '../_fixtures/block-run/calendar-day';
import { toTimedEvent } from '../_fixtures/block-run/timed-events';
import {
  readHistory,
  readStepDetails,
  toEventsOfRuns,
} from '../_fixtures/history-screen/played-history';
import { toRoutine, toTask } from '../_fixtures/routine-editor/ready-routine-editor';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the run of a block in History', () => {
  it('shows "Morning" as one row that holds its routine and the task of its view', async () => {
    const tasks = [toTask('Shower', 600), toTask('Wipe mirror', 480)];
    const getUp = toRoutine('Get up', tasks.slice(0, 1));
    const tidy = toViewOf('Tidy', ['Wipe']);
    const day = new CalendarDay({
      tasks,
      routines: [getUp],
      taskViews: [tidy],
      blocks: [toTestBlock('Morning', { entries: toEntries([getUp, tidy]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '07:30'])]),
    });
    await day.openAt('07:00');
    await day.playUntil('07:18');

    const rows = readHistory({
      events: toEventsOfRuns(day),
      tasks,
      pressed: ['Morning', 'Get up', 'Shower'],
    });

    expect(rows).toEqual([
      '07:00 Morning: Ended, 18 min',
      '  Get up: 10 min',
      '    Shower: 10 min',
      '      Do it: 10 min',
      '  Wipe mirror: 8 min',
    ]);
    day.close();
  });

  it('shows "Sleep" with its start and its length', async () => {
    const day = new CalendarDay({
      calendarRead: toCalendarRead([toTimedEvent('sleep', 'Sleep', ['13:00', '14:30'])]),
    });
    await day.openAt('12:00');
    await day.playUntil('14:31');

    const rows = readHistory({ events: toEventsOfRuns(day), tasks: [], pressed: [] });

    expect(rows).toEqual(['13:00 Sleep: Ended, 1 h 30 min']);
    day.close();
  });

  it('shows a step that the end of the block cut off as stopped', async () => {
    const mop = toTask('Mop floor', 1200);
    const getUp = toRoutine('Get up', [mop]);
    const day = new CalendarDay({
      tasks: [mop],
      routines: [getUp],
      blocks: [toTestBlock('Morning', { entries: toEntries([getUp]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '07:15'])]),
    });
    await day.openAt('07:00');
    await day.playUntil('07:15');

    const rows = readHistory({
      events: toEventsOfRuns(day),
      tasks: [mop],
      pressed: ['Morning', 'Get up', 'Mop floor'],
    });

    expect(rows).toEqual([
      '07:00 Morning: Ended, 15 min',
      '  Get up: 15 min',
      '    Mop floor: 15 min',
      '      Do it: Stopped at 15 min',
    ]);
    day.close();
  });

  it('gives "Morning" a second row when it starts again at 07:22', async () => {
    const shower = toTask('Wipe shower', 1080);
    const mirror = toTask('Wipe mirror', 300);
    const tidy = toViewOf('Tidy', ['Wipe']);
    const day = new CalendarDay({
      tasks: [shower],
      taskViews: [tidy],
      blocks: [toTestBlock('Morning', { entries: toEntries([tidy]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '07:30'])]),
    });
    await day.openAt('07:00');
    await day.playUntil('07:22');
    await day.change({ tasks: [...day.lists.tasks, mirror] });
    await day.playUntil('07:27');

    const rows = readHistory({ events: toEventsOfRuns(day), tasks: [shower, mirror] });

    expect(rows).toEqual(['07:22 Morning: Ended, 5 min', '07:00 Morning: Ended, 18 min']);
    day.close();
  });

  it('shows the ended steps of "Morning" while it still runs', async () => {
    const tasks = [toTask('Shower', 600), toTask('Dress', 300), toTask('Wipe mirror', 480)];
    const getUp = toRoutine('Get up', tasks.slice(0, 2));
    const tidy = toViewOf('Tidy', ['Wipe']);
    const day = new CalendarDay({
      tasks,
      routines: [getUp],
      taskViews: [tidy],
      blocks: [toTestBlock('Morning', { entries: toEntries([getUp, tidy]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '07:30'])]),
    });
    const pressed = ['Morning', 'Get up'];
    await day.openAt('07:00');
    await day.playUntil('07:12');
    const duringRoutine = readHistory({
      events: toEventsOfRuns(day),
      goingStepRuns: day.goingStepRuns,
      tasks,
      pressed,
    });
    await day.playUntil('07:16');
    const duringView = readHistory({
      events: toEventsOfRuns(day),
      goingStepRuns: day.goingStepRuns,
      tasks,
      pressed,
    });

    expect(duringRoutine).toEqual([
      '07:00 Morning: In progress',
      '  Get up: 10 min',
      '    Shower: 10 min',
    ]);
    expect(duringView).toEqual([
      '07:00 Morning: In progress',
      '  Get up: 15 min',
      '    Shower: 10 min',
      '    Dress: 5 min',
    ]);
    day.close();
  });

  it('names the routine and the block in the details of a step', async () => {
    const shower = toTask('Shower', 600);
    const getUp = toRoutine('Get up', [shower]);
    const day = new CalendarDay({
      tasks: [shower],
      routines: [getUp],
      blocks: [toTestBlock('Morning', { entries: toEntries([getUp]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '07:30'])]),
    });
    await day.openAt('07:00');
    await day.playUntil('07:10');

    const details = readStepDetails(
      {
        events: toEventsOfRuns(day),
        tasks: [shower],
        pressed: ['Morning', 'Get up', 'Shower'],
      },
      'Do it'
    );

    expect(details.slice(2)).toEqual([
      'Task: Shower',
      'Routine: Get up',
      'Block: Morning',
      'Length: 10 min',
      'Time spent: 10 min',
      'Result: Done',
    ]);
    day.close();
  });

  it('finds "Morning" by the word "block"', async () => {
    const shower = toTask('Shower', 600);
    const getUp = toRoutine('Get up', [shower]);
    const day = new CalendarDay({
      tasks: [shower],
      routines: [getUp],
      blocks: [toTestBlock('Morning', { entries: toEntries([getUp]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '07:30'])]),
    });
    await day.openAt('07:00');
    await day.playUntil('07:10');

    const rows = readHistory({ events: toEventsOfRuns(day), tasks: [shower], search: 'block' });

    expect(rows).toEqual(['07:00 Morning: Ended, 10 min']);
    day.close();
  });
});
