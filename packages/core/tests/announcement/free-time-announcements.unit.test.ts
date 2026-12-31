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

describe('the free time announcement', () => {
  it('says each stretch of free time of the day, and none during an appointment', async () => {
    const shower = toTaskWithSteps('Shower', [{ title: 'Shower', estimateSeconds: 1080 }]);
    const report = toTaskWithSteps('Report', [{ title: 'Report', estimateSeconds: 3600 }]);
    const morning = toViewOf('Morning view', ['Shower']);
    const work = toViewOf('Work view', ['Report']);
    const day = new CalendarDay(
      {
        tasks: [shower, report],
        taskViews: [morning, work],
        blocks: [
          toTestBlock('Morning', { entries: toEntries([morning]), announcesWarning: false }),
          toTestBlock('Work', { entries: toEntries([work]), announcesWarning: false }),
        ],
        calendarRead: toCalendarRead([
          toTimedEvent('first', 'Morning', ['07:00', '07:30']),
          toTimedEvent('second', 'Work', ['08:00', '09:00']),
          toTimedEvent('third', 'Dentist', ['09:00', '09:30']),
        ]),
      },
      'UTC'
    );
    await day.openAt('06:59');
    const listener = day.listen({ announcesFreeTime: true });

    await day.playUntil('10:00');

    expect(listener.readHeard()).toEqual([
      '07:00:00 Morning',
      '07:00:01 Shower',
      '07:18:00 Morning ended',
      '07:18:01 Free time until 08:00, then Work',
      '08:00:00 Work',
      '08:00:01 Report',
      '09:00:00 Work ended',
      '09:30:00 Free time for the rest of the day',
    ]);
    day.close();
  });

  it('says nothing between two blocks without a gap', async () => {
    const shower = toTaskWithSteps('Shower', [{ title: 'Shower', estimateSeconds: 1800 }]);
    const report = toTaskWithSteps('Report', [{ title: 'Report', estimateSeconds: 3600 }]);
    const morning = toViewOf('Morning view', ['Shower']);
    const work = toViewOf('Work view', ['Report']);
    const day = new CalendarDay(
      {
        tasks: [shower, report],
        taskViews: [morning, work],
        blocks: [
          toTestBlock('Morning', { entries: toEntries([morning]), announcesWarning: false }),
          toTestBlock('Work', { entries: toEntries([work]), announcesWarning: false }),
        ],
        calendarRead: toCalendarRead([
          toTimedEvent('first', 'Morning', ['07:00', '07:30']),
          toTimedEvent('second', 'Work', ['07:30', '09:00']),
        ]),
      },
      'UTC'
    );
    await day.openAt('06:59');
    const listener = day.listen({ announcesFreeTime: true });

    await day.playUntil('07:31');

    expect(listener.readHeard()).toEqual([
      '07:00:00 Morning',
      '07:00:01 Shower',
      '07:30:00 Morning ended',
      '07:30:01 Work',
      '07:30:03 Report',
    ]);
    day.close();
  });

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

  it('stays silent when you open the app during free time', async () => {
    const day = new CalendarDay(
      {
        calendarRead: toCalendarRead([toTimedEvent('work', 'Work', ['08:00', '09:00'])]),
      },
      'UTC'
    );
    await day.openAt('07:20');
    const listener = day.listen({ announcesFreeTime: true });

    await day.playUntil('07:40');

    expect(listener.readHeard()).toEqual([]);
    day.close();
  });

  it('says the free time after a routine that you started yourself', async () => {
    const squats = toTaskWithSteps('Squats', [{ title: 'Squats', estimateSeconds: 300 }]);
    const routine = toRoutine('Workout', [squats]);
    const day = new CalendarDay({ tasks: [squats], routines: [routine] }, 'UTC');
    await day.openAt('07:00');
    const listener = day.listen({ announcesFreeTime: true });
    await day.startRoutine(routine.id);

    await day.playUntil('07:06');

    expect(listener.readHeard()).toEqual([
      '07:00:00 Workout',
      '07:00:01 Squats',
      '07:05:00 Workout complete',
      '07:05:01 Free time for the rest of the day',
    ]);
    day.close();
  });

  it('ends the free time at the end of a background step', async () => {
    const laundry = toTaskWithSteps('Laundry', [
      { title: 'Dry', estimateSeconds: 1800, runsInBackground: true },
      { title: 'Fold', estimateSeconds: 300 },
    ]);
    const wipe = toTaskWithSteps('Wipe', [{ title: 'Wipe', estimateSeconds: 300 }]);
    const home = toViewOf('Home', ['Laundry', 'Wipe']);
    const day = new CalendarDay(
      {
        tasks: [laundry, wipe],
        taskViews: [home],
        blocks: [toTestBlock('Housework', { entries: toEntries([home]), announcesWarning: false })],
        calendarRead: toCalendarRead([toTimedEvent('event', 'Housework', ['10:00', '11:00'])]),
      },
      'UTC'
    );
    await day.openAt('09:59');
    const listener = day.listen({ announcesFreeTime: true });

    await day.playUntil('10:36');

    expect(listener.readHeard()).toEqual([
      '10:00:00 Housework',
      '10:00:01 Dry',
      '10:00:03 Wipe',
      '10:05:00 Housework ended',
      '10:05:01 Free time until 10:30',
      '10:30:00 Resuming Laundry',
      '10:30:01 Fold',
      '10:35:00 Free time for the rest of the day',
    ]);
    day.close();
  });

  it('stays silent while its switch is off', async () => {
    const day = new CalendarDay(
      {
        calendarRead: toCalendarRead([toTimedEvent('call', 'Call', ['07:00', '07:15'])]),
      },
      'UTC'
    );
    await day.openAt('06:59');
    const listener = day.listen({ announcesFreeTime: false });
    await day.playUntil('07:20');
    listener.announcesFreeTime = true;

    await day.playUntil('07:40');

    expect(listener.readHeard()).toEqual([]);
    day.close();
  });
});
