import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toTestBlock } from '../_fixtures/block/test-block';
import { CalendarDay, toCalendarRead, toEntries } from '../_fixtures/block-run/calendar-day';
import { toTimedEvent } from '../_fixtures/block-run/timed-events';
import { toRoutine, toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import { toStepTask } from '../_fixtures/routine-run/background-run';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('"Sleep" from 23:00 to 07:00 while the app is closed', () => {
  it('keeps "Read" paused since 23:00 with 15 of 40 minutes played', async () => {
    const read = toTask('Read', 2400);
    const reading = toRoutine('Reading', [read]);
    const day = new CalendarDay({
      tasks: [read],
      routines: [reading],
      calendarRead: toCalendarRead([toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00'])]),
    });
    await day.openAt('22:45');
    await day.startRoutine(reading.id);
    await day.playUntil('22:50');
    day.close();

    await day.openAt('2026-12-29T07:30');

    expect(day.now).toBe('Reading: Read, paused');
    expect(new Date(day.state.pausedAt ?? 0).toISOString()).toBe('2026-12-28T23:00:00.000Z');
    expect((day.state.currentEndsAt - (day.state.pausedAt ?? 0)) / 60_000).toBe(25);
    day.close();
  });

  it('runs "Load dryer" since 07:00 when the run waited for "Wash", which ended at 01:45', async () => {
    const laundry = toStepTask('Laundry', [
      ['Wash', 180, 'background'],
      ['Load dryer', 45],
    ]);
    const evening = toRoutine('Evening', [laundry]);
    const day = new CalendarDay({
      tasks: [laundry],
      routines: [evening],
      calendarRead: toCalendarRead([toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00'])]),
    });
    await day.openAt('22:45');
    await day.startRoutine(evening.id);
    await day.playUntil('22:50');
    day.close();

    await day.openAt('2026-12-29T07:30');

    expect(day.now).toBe('Evening: Laundry, running');
    expect((day.state.currentEndsAt - Date.now()) / 60_000).toBe(15);
    day.close();
  });

  it('runs "Load dryer" since 07:00 when only "Wash" was going after you stopped the run', async () => {
    const laundry = toStepTask('Laundry', [
      ['Wash', 180, 'background'],
      ['Load dryer', 45],
    ]);
    const read = toTask('Read', 600);
    const evening = toRoutine('Evening', [laundry, read]);
    const day = new CalendarDay({
      tasks: [laundry, read],
      routines: [evening],
      calendarRead: toCalendarRead([toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00'])]),
    });
    await day.openAt('22:45');
    await day.startRoutine(evening.id);
    await day.send({ type: 'stopConfirmed' });
    await day.playUntil('22:50');
    day.close();

    await day.openAt('2026-12-29T07:30');

    expect(day.now).toBe('Evening: Laundry, running');
    expect((day.state.currentEndsAt - Date.now()) / 60_000).toBe(15);
    day.close();
  });

  it('keeps a routine running that you started at 03:00, when you open the app again at 03:20', async () => {
    const read = toTask('Read', 3600);
    const night = toRoutine('Night', [read]);
    const day = new CalendarDay({
      tasks: [read],
      routines: [night],
      calendarRead: toCalendarRead([toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00'])]),
    });
    await day.openAt('22:45');
    await day.playUntil('2026-12-29T03:00');
    await day.startRoutine(night.id);
    await day.playUntil('2026-12-29T03:10');
    day.close();

    await day.openAt('2026-12-29T03:20');

    expect(day.now).toBe('Night: Read, running');
    day.close();
  });

  it('keeps "Load dryer" for later when "Morning" also starts at 07:00', async () => {
    const laundry = toStepTask('Laundry', [
      ['Wash', 180, 'background'],
      ['Load dryer', 5],
    ]);
    const [read, shower] = [toTask('Read', 60), toTask('Shower', 1200)];
    const evening = toRoutine('Evening', [laundry, read]);
    const routine = toRoutine('Morning routine', [shower]);
    const day = new CalendarDay({
      tasks: [laundry, read, shower],
      routines: [evening, routine],
      blocks: [toTestBlock('Morning', { entries: toEntries([routine]) })],
      calendarRead: toCalendarRead([
        toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00']),
        toTimedEvent('morning', 'Morning', ['2026-12-29T06:30', '2026-12-29T07:30']),
      ]),
    });
    await day.openAt('22:45');
    await day.startRoutine(evening.id);
    await day.playUntil('22:50');
    day.close();

    await day.openAt('2026-12-29T07:10');

    expect(day.now).toBe('Morning: Shower, running');
    expect(day.waitingNames).toEqual(['Evening']);
    expect(day.readTask('Laundry')?.steps[1]).toMatchObject({ status: 'ready' });
    day.close();
  });

  it('keeps a stopped routine for later when "Morning" also starts at 07:00', async () => {
    const laundry = toStepTask('Laundry', [
      ['Wash', 180, 'background'],
      ['Load dryer', 5],
    ]);
    const [read, shower] = [toTask('Read', 60), toTask('Shower', 1200)];
    const evening = toRoutine('Evening', [laundry, read]);
    const routine = toRoutine('Morning routine', [shower]);
    const day = new CalendarDay({
      tasks: [laundry, read, shower],
      routines: [evening, routine],
      blocks: [toTestBlock('Morning', { entries: toEntries([routine]) })],
      calendarRead: toCalendarRead([
        toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00']),
        toTimedEvent('morning', 'Morning', ['2026-12-29T06:30', '2026-12-29T07:30']),
      ]),
    });
    await day.openAt('22:45');
    await day.startRoutine(evening.id);
    await day.send({ type: 'stopConfirmed' });
    await day.playUntil('22:50');
    day.close();

    await day.openAt('2026-12-29T07:10');

    expect(day.now).toBe('Morning: Shower, running');
    expect(day.waitingNames).toEqual(['Evening']);
    expect(day.readTask('Laundry')?.steps[1]).toMatchObject({ status: 'ready' });
    day.close();
  });

  it('ends in History at 07:00 when you open the app two days later', async () => {
    const day = new CalendarDay({
      calendarRead: toCalendarRead([toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00'])]),
    });
    await day.openAt('22:45');
    await day.playUntil('23:30');
    day.close();
    day.lists = { ...day.lists, calendarRead: toCalendarRead([]) };

    await day.openAt('2026-12-31T09:00');

    expect(day.ends).toMatchObject([{ blockName: 'Sleep', endedAt: '2026-12-29T07:00:00.000Z' }]);
    day.close();
  });

  it('is in History from the opening at 23:30 until 07:00, and not when it passed whole', async () => {
    const day = new CalendarDay({
      calendarRead: toCalendarRead([toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00'])]),
    });
    await day.openAt('23:30');
    await day.playUntil('23:40');
    day.close();
    await day.openAt('2026-12-29T07:30');
    day.close();
    const passed = new CalendarDay({ calendarRead: day.lists.calendarRead });
    await passed.openAt('2026-12-29T07:30');

    expect(day.starts).toMatchObject([
      { blockName: 'Sleep', startedAt: '2026-12-28T23:30:00.000Z', isRestart: false },
    ]);
    expect(day.ends).toMatchObject([
      { blockName: 'Sleep', endedAt: '2026-12-29T07:00:00.000Z', stepRuns: [] },
    ]);
    expect(passed.starts).toEqual([]);
    passed.close();
  });
});

describe('"Sleep" in History', () => {
  it('starts at 23:00 and ends at 07:00', async () => {
    const day = new CalendarDay({
      calendarRead: toCalendarRead([toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00'])]),
    });
    await day.openAt('22:45');

    await day.playUntil('2026-12-29T07:01');

    expect(day.starts).toMatchObject([
      { blockName: 'Sleep', startedAt: '2026-12-28T23:00:00.000Z', isRestart: false },
    ]);
    expect(day.ends).toMatchObject([
      { blockName: 'Sleep', endedAt: '2026-12-29T07:00:00.000Z', stepRuns: [] },
    ]);
    day.close();
  });
});
