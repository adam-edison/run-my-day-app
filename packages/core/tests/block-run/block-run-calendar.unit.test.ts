import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toTestBlock } from '../_fixtures/block/test-block';
import {
  CalendarDay,
  toCalendarRead,
  toEntries,
  toViewOf,
} from '../_fixtures/block-run/calendar-day';
import { toTimedEvent } from '../_fixtures/block-run/timed-events';
import { toRoutine, toTask } from '../_fixtures/routine-editor/ready-routine-editor';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a change of a running event', () => {
  it('moves the end of the run with the end of its event', async () => {
    const shower = toTask('Shower', 2400);
    const routine = toRoutine('Morning routine', [shower]);
    const day = new CalendarDay({
      tasks: [shower],
      routines: [routine],
      blocks: [toTestBlock('Morning', { entries: toEntries([routine]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '08:00'])]),
    });
    await day.openAt('07:00');
    const before = day.state.blockEndsAt;

    await day.changeEvents([toTimedEvent('event', 'Morning', ['07:00', '07:20'])]);
    const after = day.state.blockEndsAt;
    await day.playUntil('07:20');

    expect([before, after]).toEqual([
      Date.parse('2026-12-28T08:00:00.000Z'),
      Date.parse('2026-12-28T07:20:00.000Z'),
    ]);
    expect(day.readStep('Shower')).toMatchObject({ status: 'interrupted', elapsedSeconds: 1200 });
    day.close();
  });

  it('ends "Morning" now when its event gets an end that has passed', async () => {
    const shower = toTask('Shower', 2400);
    const routine = toRoutine('Morning routine', [shower]);
    const day = new CalendarDay({
      tasks: [shower],
      routines: [routine],
      blocks: [toTestBlock('Morning', { entries: toEntries([routine]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['09:30', '10:30'])]),
    });
    await day.openAt('09:30');
    await day.playUntil('09:40');

    await day.changeEvents([toTimedEvent('event', 'Morning', ['09:00', '09:20'])]);

    expect(day.now).toBe('nothing runs');
    expect(day.readStep('Shower')).toMatchObject({ status: 'interrupted', elapsedSeconds: 600 });
    day.close();
  });

  it('ends "Morning" when its event is deleted', async () => {
    const shower = toTask('Shower', 600);
    const routine = toRoutine('Morning routine', [shower]);
    const day = new CalendarDay({
      tasks: [shower],
      routines: [routine],
      blocks: [toTestBlock('Morning', { entries: toEntries([routine]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '08:00'])]),
    });
    await day.openAt('07:00');
    await day.playUntil('07:04');

    await day.changeEvents([]);

    expect(day.now).toBe('nothing runs');
    expect(day.readStep('Shower')).toMatchObject({ status: 'interrupted', elapsedSeconds: 240 });
    day.close();
  });

  it('ends "Morning" and starts "Workout" when the event gets that name', async () => {
    const tasks = [toTask('Shower', 600), toTask('Squats', 600)];
    const morning = toViewOf('Fresh', ['Shower']);
    const train = toViewOf('Train', ['Squats']);
    const day = new CalendarDay({
      tasks,
      taskViews: [morning, train],
      blocks: [
        toTestBlock('Morning', { entries: toEntries([morning]) }),
        toTestBlock('Workout', { entries: toEntries([train]) }),
      ],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '08:00'])]),
    });
    await day.openAt('07:00');
    await day.playUntil('07:04');

    await day.changeEvents([toTimedEvent('event', 'Workout', ['07:00', '08:00'])]);

    expect(day.now).toBe('Workout: Squats, running');
    expect(day.waitingNames).toEqual([]);
    expect(day.readStep('Shower')?.status).toBe('interrupted');
    day.close();
  });

  it('runs "Workout" again at 10:05 until 10:30, with "Squats" at 3 of its 5 minutes', async () => {
    const tasks = [toTask('Warm up', 3420), toTask('Squats', 300), toTask('Cool down', 300)];
    const routine = toRoutine('Training', tasks);
    const day = new CalendarDay({
      tasks,
      routines: [routine],
      blocks: [toTestBlock('Workout', { entries: toEntries([routine]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Workout', ['09:00', '10:10'])]),
    });
    await day.openAt('09:00');
    await day.playUntil('09:58');
    await day.changeEvents([toTimedEvent('event', 'Workout', ['09:00', '10:00'])]);
    await day.playUntil('10:05');
    const afterEnd = [day.now, day.readStep('Squats')?.elapsedSeconds];

    await day.changeEvents([toTimedEvent('event', 'Workout', ['09:00', '10:30'])]);

    expect(afterEnd).toEqual(['nothing runs', 180]);
    expect(day.now).toBe('Workout: Squats, running');
    expect((day.state.currentEndsAt - Date.now()) / 60_000).toBe(2);
    expect(day.stepsAhead).toEqual(['Squats', 'Cool down']);
    expect(day.state.blockEndsAt).toBe(Date.parse('2026-12-28T10:30:00.000Z'));
    day.close();
  });
});

describe('two blocks that overlap', () => {
  it('pauses "Morning" for "Workout", and ends "Morning" at 08:00 during that pause', async () => {
    const tasks = [toTask('Shower', 2700), toTask('Squats', 2400)];
    const fresh = toViewOf('Fresh', ['Shower']);
    const train = toViewOf('Train', ['Squats']);
    const day = new CalendarDay({
      tasks,
      taskViews: [fresh, train],
      blocks: [
        toTestBlock('Morning', { entries: toEntries([fresh]) }),
        toTestBlock('Workout', { entries: toEntries([train]) }),
      ],
      calendarRead: toCalendarRead([
        toTimedEvent('first', 'Morning', ['07:00', '08:00']),
        toTimedEvent('second', 'Workout', ['07:30', '08:30']),
      ]),
    });
    await day.openAt('07:00');

    await day.playUntil('07:31');
    const overlapping = [day.now, ...day.waitingNames];
    await day.playUntil('08:05');
    const afterMorning = [day.now, ...day.waitingNames];
    await day.playUntil('08:31');

    expect(overlapping).toEqual(['Workout: Squats, running', 'Morning']);
    expect(afterMorning).toEqual(['Workout: Squats, running']);
    expect(day.now).toBe('nothing runs');
    expect(day.readStep('Shower')).toMatchObject({ status: 'interrupted', elapsedSeconds: 1800 });
    day.close();
  });
});
