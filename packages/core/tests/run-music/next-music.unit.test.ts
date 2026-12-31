import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toMusicChangeAt } from '../../src/run-music/run-music';
import { toTestBlock } from '../_fixtures/block/test-block';
import { CalendarDay, toCalendarRead, toEntries } from '../_fixtures/block-run/calendar-day';
import { toMoment, toTimedEvent } from '../_fixtures/block-run/timed-events';
import { cleaningTagId } from '../_fixtures/routine/routine-views';
import { startRoutine } from '../_fixtures/routine-run/background-run';
import { startViewRun, toLimitedView } from '../_fixtures/routine-run/view-run';
import {
  openMusicRun,
  toMusicRoutine,
  toMusicTask,
  watchMusicChanges,
} from '../_fixtures/run-music/music-run';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the time when the music of a run changes next', () => {
  it('is known before each step that changes the music, and before the end of the run', async () => {
    const workout = toMusicTask('Workout', [
      ['Push-ups', 5, 'Rock'],
      ['Stretch', 5],
      ['Rest', 5, 'No music'],
    ]);
    const brushTeeth = toMusicTask('Brush teeth', [['Brush teeth', 5]]);
    const makeBed = toMusicTask('Make bed', [['Make bed', 5]]);
    const contents = [makeBed, workout, brushTeeth];
    const actor = await openMusicRun([toMusicRoutine('Morning', 'Calm', contents)]);

    await startRoutine(actor, 'Morning');
    const changes = await watchMusicChanges(actor, 30);

    expect(changes).toEqual([
      '09:05:00 Calm -> Rock, expected',
      '09:15:00 Rock -> No music, expected',
      '09:20:00 No music -> Calm, expected',
      '09:25:00 Calm -> nothing, expected',
    ]);
    actor.stop();
  });

  it('is known before an inner routine with its own music starts and ends', async () => {
    const makeBed = toMusicTask('Make bed', [['Make bed', 5]]);
    const pushUps = toMusicTask('Push-ups', [['Push-ups', 5]]);
    const shower = toMusicTask('Shower', [['Shower', 5]]);
    const workout = toMusicRoutine('Workout', 'Rock', [pushUps]);
    const contents = [makeBed, workout, shower];
    const actor = await openMusicRun([toMusicRoutine('Morning', 'Calm', contents)]);

    await startRoutine(actor, 'Morning');
    const changes = await watchMusicChanges(actor, 12);

    expect(changes).toEqual(['09:05:00 Calm -> Rock, expected', '09:10:00 Rock -> Calm, expected']);
    actor.stop();
  });

  it('is known when a background step starts, changes, and comes back', async () => {
    const laundry = toMusicTask('Laundry', [
      ['Load', 5],
      ['Wash', 10, 'Rock', 'background'],
      ['Dry', 10, 'Focus', 'background'],
      ['Fold', 5],
    ]);
    const vacuum = toMusicTask('Vacuum', [['Vacuum', 30]]);
    const actor = await openMusicRun([toMusicRoutine('Housework', 'Calm', [laundry, vacuum])]);

    await startRoutine(actor, 'Housework');
    const changes = await watchMusicChanges(actor, 45);

    expect(changes).toEqual([
      '09:05:00 Calm -> Rock, expected',
      '09:15:00 Rock -> Focus, expected',
      '09:40:00 Focus -> nothing, expected',
    ]);
    actor.stop();
  });

  it('is known before each loop of a step that starts its music again', async () => {
    const task = toMusicTask('Plank', [['Plank', 5, 'Rock']]);
    const plank = { ...task, steps: task.steps.map(step => ({ ...step, loopCount: 2 })) };
    const actor = await openMusicRun([toMusicRoutine('Workout', 'Calm', [plank])]);

    await startRoutine(actor, 'Workout');
    const changes = await watchMusicChanges(actor, 12);

    expect(changes).toEqual([
      '09:05:00 Rock -> Rock, expected',
      '09:10:00 Rock -> nothing, expected',
    ]);
    actor.stop();
  });

  it('is known before the second of two routines ends', async () => {
    const sweep = toMusicTask('Sweep floor', [['Sweep floor', 30]]);
    const brush = toMusicTask('Brush teeth', [['Brush teeth', 5]]);
    const actor = await openMusicRun([
      toMusicRoutine('Cleaning', 'Calm', [sweep]),
      toMusicRoutine('Bedtime', 'Sleep', [brush]),
    ]);
    await startRoutine(actor, 'Cleaning');

    await startRoutine(actor, 'Bedtime');
    const changes = await watchMusicChanges(actor, 10);

    expect(changes).toEqual(['09:05:00 Sleep -> Calm, expected']);
    actor.stop();
  });

  it('is unknown during a step with wait for done', async () => {
    const task = toMusicTask('Workout', [
      ['Push-ups', 5, 'Rock'],
      ['Stretch', 5, 'Focus'],
    ]);
    const steps = task.steps.map((step, index) => ({ ...step, waitForDone: index === 0 }));
    const actor = await openMusicRun([toMusicRoutine('Morning', 'Calm', [{ ...task, steps }])]);

    await startRoutine(actor, 'Morning');

    expect(toMusicChangeAt(actor.getSnapshot())).toBe(Number.POSITIVE_INFINITY);
    actor.stop();
  });

  it('is the end of the block when the block ends before the step', async () => {
    const shower = toMusicTask('Shower', [['Shower', 30]]);
    const routine = toMusicRoutine('Morning', 'Calm', [shower]);
    const day = new CalendarDay({
      tasks: [shower],
      routines: [routine],
      blocks: [toTestBlock('Morning', { entries: toEntries([routine]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '07:15'])]),
    });
    await day.openAt('06:59');
    await day.playUntil('07:05');

    expect(toMusicChangeAt(day.requireActor().getSnapshot())).toBe(toMoment('07:15'));
    day.close();
  });

  it('is the end of the view when the view has less time than the step needs', async () => {
    const vacuum = toMusicTask('Vacuum', [['Vacuum', 15, 'Rock']]);
    const shower = toMusicTask('Shower', [['Shower', 5, 'Calm']]);
    const view = toLimitedView('Kitchen care', { unit: 'minutes', count: 10 });
    vi.setSystemTime(Date.parse('2026-12-16T09:00:00.000Z'));
    const day = await startViewRun([view, shower], {
      tasks: [{ ...vacuum, tagIds: [cleaningTagId] }, shower],
    });

    const changes = await watchMusicChanges(day.requireActor(), 12);

    expect(changes).toEqual(['09:10:00 Rock -> Calm, expected']);
    day.close();
  });

  it('is the end of the view during a step with wait for done', async () => {
    const vacuum = toMusicTask('Vacuum', [['Vacuum', 5, 'Rock']]);
    const steps = vacuum.steps.map(step => ({ ...step, waitForDone: true }));
    const shower = toMusicTask('Shower', [['Shower', 5, 'Calm']]);
    const view = toLimitedView('Kitchen care', { unit: 'minutes', count: 10 });
    vi.setSystemTime(Date.parse('2026-12-16T09:00:00.000Z'));
    const day = await startViewRun([view, shower], {
      tasks: [{ ...vacuum, steps, tagIds: [cleaningTagId] }, shower],
    });

    const changes = await watchMusicChanges(day.requireActor(), 12);

    expect(changes).toEqual(['09:10:00 Rock -> Calm, expected']);
    day.close();
  });

  it('is unknown while the run is paused', async () => {
    const workout = toMusicTask('Workout', [
      ['Push-ups', 5, 'Rock'],
      ['Stretch', 5, 'Calm'],
    ]);
    const actor = await openMusicRun([toMusicRoutine('Morning', 'Calm', [workout])]);
    await startRoutine(actor, 'Morning');
    const running = toMusicChangeAt(actor.getSnapshot());

    actor.send({ type: 'paused' });

    expect(running).toBe(Date.parse('2026-12-16T09:05:00.000Z'));
    expect(toMusicChangeAt(actor.getSnapshot())).toBe(Number.POSITIVE_INFINITY);
    actor.stop();
  });
});
