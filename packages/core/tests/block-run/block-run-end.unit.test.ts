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
import { waitingForDone } from '../_fixtures/routine-run/routine-run';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the end of a block', () => {
  it('interrupts "Pack gym bag" at 3 of its 5 minutes, and leaves "Vitamins" due', async () => {
    const tasks = [toTask('Shower', 1620), toTask('Pack gym bag', 300), toTask('Vitamins', 300)];
    const routine = toRoutine('Morning routine', tasks);
    const day = new CalendarDay({
      tasks,
      routines: [routine],
      blocks: [toTestBlock('Morning', { entries: toEntries([routine]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '07:32'])]),
    });
    await day.openAt('07:00');
    await day.playUntil('07:27');
    await day.changeEvents([toTimedEvent('event', 'Morning', ['07:00', '07:30'])]);

    await day.playUntil('07:31');

    expect(day.now).toBe('nothing runs');
    expect(day.readStep('Pack gym bag')).toMatchObject({
      status: 'interrupted',
      elapsedSeconds: 180,
    });
    expect(day.readStep('Vitamins')?.status).toBe('ready');
    expect(day.ends).toMatchObject([
      {
        routineName: 'Morning routine',
        outcome: 'incomplete',
        endedAt: '2026-12-28T07:30:00.000Z',
        block: { name: 'Morning' },
        stepRuns: [
          { realSeconds: 1620, outcome: 'done' },
          { realSeconds: 180, outcome: 'interrupted', stopReason: 'blockEnded' },
        ],
      },
      { blockName: 'Morning', endedAt: '2026-12-28T07:30:00.000Z', stepRuns: [] },
    ]);
    day.close();
  });

  it('resumes "Draft" at 12 minutes in the next Work block, and records 31 minutes in total', async () => {
    const report = waitingForDone(toTask('Write report', 1800));
    const work = toViewOf('Writing', ['Write']);
    const day = new CalendarDay({
      tasks: [report],
      taskViews: [work],
      blocks: [toTestBlock('Work', { entries: toEntries([work]) })],
      calendarRead: toCalendarRead([
        toTimedEvent('first', 'Work', ['09:00', '09:12']),
        toTimedEvent('second', 'Work', ['10:00', '11:00']),
      ]),
    });
    await day.openAt('09:00');
    await day.playUntil('09:30');
    const betweenBlocks = day.readStep('Write report');

    await day.playUntil('10:00');
    const leftMinutes = (day.state.currentEndsAt - Date.now()) / 60_000;
    await day.playUntil('10:19');
    await day.send({ type: 'doneConfirmed' });

    expect(betweenBlocks).toMatchObject({ status: 'interrupted', elapsedSeconds: 720 });
    expect(leftMinutes).toBe(18);
    expect(day.readStep('Write report')).toMatchObject({ status: 'done', timeSpentSeconds: 1860 });
    expect(day.ends.map(({ stepRuns }) => stepRuns)).toMatchObject([
      [{ realSeconds: 720, outcome: 'interrupted' }],
      [{ realSeconds: 1140, outcome: 'done' }],
    ]);
    day.close();
  });

  it('gives "Stretch" one step run for each stretch: 15 s, 15 s, and 30 s', async () => {
    const stretch = toTask('Stretch', 60);
    const move = toViewOf('Move', ['Stretch']);
    const day = new CalendarDay({
      tasks: [stretch],
      taskViews: [move],
      blocks: [toTestBlock('Move', { entries: toEntries([move]) })],
      calendarRead: toCalendarRead([
        toTimedEvent('first', 'Move', ['07:00', '07:01']),
        toTimedEvent('second', 'Move', ['08:00', '08:01']),
        toTimedEvent('third', 'Move', ['09:00', '09:01']),
      ]),
    });
    await day.openAt('06:59');
    await day.playUntil('07:00');
    await vi.advanceTimersByTimeAsync(15_000);
    await day.changeEvents(day.lists.calendarRead.events.slice(1));
    await day.playUntil('08:00');
    await vi.advanceTimersByTimeAsync(15_000);
    await day.changeEvents(day.lists.calendarRead.events.slice(1));

    await day.playUntil('09:01');

    expect(day.ends.flatMap(({ stepRuns }) => stepRuns)).toMatchObject([
      { startedAt: '2026-12-28T07:00:00.000Z', realSeconds: 15, outcome: 'interrupted' },
      { startedAt: '2026-12-28T08:00:00.000Z', realSeconds: 15, outcome: 'interrupted' },
      { startedAt: '2026-12-28T09:00:00.000Z', realSeconds: 30, outcome: 'done' },
    ]);
    expect(day.readStep('Stretch')).toMatchObject({ status: 'done', timeSpentSeconds: 60 });
    day.close();
  });

  it('ends "Workout" at 10:00 during a pause, and keeps the 4 minutes of "Squats"', async () => {
    const squats = toTask('Squats', 600);
    const train = toViewOf('Train', ['Squats']);
    const day = new CalendarDay({
      tasks: [squats],
      taskViews: [train],
      blocks: [toTestBlock('Workout', { entries: toEntries([train]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Workout', ['09:45', '10:00'])]),
    });
    await day.openAt('09:45');
    await day.playUntil('09:49');
    await day.send({ type: 'paused' });

    await day.playUntil('10:01');

    expect(day.now).toBe('nothing runs');
    expect(day.readStep('Squats')).toMatchObject({ status: 'interrupted', elapsedSeconds: 240 });
    day.close();
  });

  it('completes a step that ends at the same moment as its block', async () => {
    const shower = toTask('Shower', 1800);
    const routine = toRoutine('Morning routine', [shower]);
    const day = new CalendarDay({
      tasks: [shower],
      routines: [routine],
      blocks: [toTestBlock('Morning', { entries: toEntries([routine]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '07:30'])]),
    });
    await day.openAt('07:00');

    await day.playUntil('07:31');

    expect(day.readStep('Shower')?.status).toBe('done');
    expect(day.ends).toMatchObject([
      { routineName: 'Morning routine', outcome: 'complete' },
      { blockName: 'Morning', endedAt: '2026-12-28T07:30:00.000Z' },
    ]);
    day.close();
  });

  it('completes the last step of a full block that the app started 2 seconds late', async () => {
    const tasks = [toTask('Shower', 1200), toTask('Dress', 600)];
    const routine = toRoutine('Morning routine', tasks);
    const day = new CalendarDay({
      tasks,
      routines: [routine],
      blocks: [toTestBlock('Morning', { entries: toEntries([routine]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '07:30'])]),
    });
    await day.openAt('07:00:02');
    const secondsLeft = (day.state.currentEndsAt - Date.now()) / 1000;

    await day.playUntil('07:31');

    expect(secondsLeft).toBe(1198);
    expect(day.now).toBe('nothing runs');
    expect(day.readStep('Dress')?.status).toBe('done');
    day.close();
  });

  it('does not stop when you ask to stop a block', async () => {
    const shower = toTask('Shower', 600);
    const routine = toRoutine('Morning routine', [shower]);
    const day = new CalendarDay({
      tasks: [shower],
      routines: [routine],
      blocks: [toTestBlock('Morning', { entries: toEntries([routine]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '08:00'])]),
    });
    await day.openAt('07:00');
    await day.send({ type: 'paused' });

    await day.send({ type: 'stopConfirmed' });

    expect(day.now).toBe('Morning: Shower, paused');
    day.close();
  });

  it('starts "Draft" over after you stop your own run of it', async () => {
    const draft = {
      ...toTask('Draft', 1800),
      steps: toTask('Draft', 1800).steps.map(step => ({
        ...step,
        status: 'interrupted' as const,
        elapsedSeconds: 720,
      })),
    };
    const routine = toRoutine('Writing', [draft]);
    const day = new CalendarDay({ tasks: [draft], routines: [routine] });
    await day.openAt('09:00');
    await day.startRoutine(routine.id);
    await day.playUntil('09:05');
    const leftMinutes = (day.state.currentEndsAt - Date.now()) / 60_000;

    await day.send({ type: 'stopConfirmed' });

    expect(leftMinutes).toBe(13);
    expect(day.readStep('Draft')?.status).toBe('ready');
    expect(day.readStep('Draft')?.elapsedSeconds).toBeUndefined();
    day.close();
  });
});
