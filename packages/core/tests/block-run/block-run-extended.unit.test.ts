import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toTestBlock } from '../_fixtures/block/test-block';
import { toSteppedTask } from '../_fixtures/block-run/block-play';
import { CalendarDay, toCalendarRead, toEntries } from '../_fixtures/block-run/calendar-day';
import { toTimedEvent } from '../_fixtures/block-run/timed-events';
import { toRoutine } from '../_fixtures/routine-editor/ready-routine-editor';
import { changeSquats, extendWorkout, openEndedWorkout } from '../_fixtures/block-run/training-day';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a step that you skipped before the event of the block got a new end', () => {
  it('stays open when the last step of its task ends in the background', async () => {
    const laundry = toSteppedTask('Laundry', [60, 600, 600]);
    const steps = laundry.steps.map((step, index) => ({ ...step, runsInBackground: index === 2 }));
    const routine = toRoutine('Chores', [{ ...laundry, steps }]);
    const day = new CalendarDay({
      tasks: [{ ...laundry, steps }],
      routines: [routine],
      blocks: [toTestBlock('Housework', { entries: toEntries([routine]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Housework', ['09:00', '10:00'])]),
    });
    await day.openAt('09:00');
    await day.send({ type: 'stepSkipped' });
    await day.playUntil('09:05');
    await day.changeEvents([toTimedEvent('event', 'Housework', ['09:00', '09:05'])]);
    await day.playUntil('09:06');
    const afterEnd = day.now;

    await day.changeEvents([toTimedEvent('event', 'Housework', ['09:00', '10:00'])]);
    await day.playUntil('09:30');

    expect(afterEnd).toBe('nothing runs');
    expect(day.readTask('Laundry')?.steps.map(({ status }) => status)).toEqual([
      'ready',
      'done',
      'done',
    ]);
    expect(day.readTask('Laundry')?.status).not.toBe('done');
    day.close();
  });
});

describe('"Workout" that ended during "Squats" at 10:00, and gets a new end at 10:05', () => {
  it('passes over "Squats" when you finished it at 10:02', async () => {
    const day = await openEndedWorkout();
    const beforeChange = day.readStep('Squats')?.status;

    await day.change({
      tasks: changeSquats(day.lists.tasks, { status: 'done', completionCount: 1 }),
    });
    await extendWorkout(day);

    expect(beforeChange).toBe('interrupted');
    expect(day.now).toBe('Workout: Cool down, running');
    expect(day.stepsAhead).toEqual(['Cool down']);
    day.close();
  });

  it('passes over "Squats" when you deleted it at 10:02', async () => {
    const day = await openEndedWorkout();

    await day.change({ tasks: day.lists.tasks.filter(({ title }) => title !== 'Squats') });
    await extendWorkout(day);

    expect(day.now).toBe('Workout: Cool down, running');
    expect(day.stepsAhead).toEqual(['Cool down']);
    day.close();
  });

  it('plays "Squats" for 7 more minutes when you changed its estimate to 10 minutes', async () => {
    const day = await openEndedWorkout();
    const steps = day.readTask('Squats')?.steps ?? [];

    await day.change({
      tasks: changeSquats(day.lists.tasks, {
        steps: steps.map(step => ({ ...step, estimateSeconds: 600 })),
      }),
    });
    await extendWorkout(day);

    expect(day.now).toBe('Workout: Squats, running');
    expect((day.state.currentEndsAt - Date.now()) / 60_000).toBe(7);
    expect(day.stepsAhead).toEqual(['Squats', 'Cool down']);
    day.close();
  });
});
