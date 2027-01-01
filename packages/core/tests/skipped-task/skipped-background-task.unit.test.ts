import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toTestBlock } from '../_fixtures/block/test-block';
import { CalendarDay, toCalendarRead, toEntries } from '../_fixtures/block-run/calendar-day';
import { toTimedEvent } from '../_fixtures/block-run/timed-events';
import { toRoutine } from '../_fixtures/routine-editor/ready-routine-editor';
import {
  endByHand,
  openRunAt,
  playUntil,
  startRoutine,
  toLaundry,
  toStepTask,
} from '../_fixtures/routine-run/background-run';
import { toRunStore } from '../_fixtures/routine-run/routine-run';
import { startViewRun } from '../_fixtures/routine-run/view-run';
import { readSkippedList, readSkippedOfDay } from '../_fixtures/skipped-task/skipped-list';

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-28T07:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the built-in Skipped view with a task in the background', () => {
  it('holds "Laundry" when it comes back from the background in the same block and its last step finishes', async () => {
    const laundry = toStepTask('Laundry', [
      ['Load washer', 5],
      ['Wash', 10, 'background'],
      ['Load dryer', 5],
    ]);
    const vacuum = toStepTask('Vacuum', [['Vacuum', 20]]);
    const routine = toRoutine('Housework', [laundry, vacuum]);
    const day = new CalendarDay({
      tasks: [laundry, vacuum],
      routines: [routine],
      blocks: [toTestBlock('Chores', { entries: toEntries([routine]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Chores', ['09:00', '10:00'])]),
    });
    await day.openAt('09:00');
    await day.send({ type: 'stepSkipped' });

    await day.playUntil('09:22');
    const whileDryer = { now: day.now, skipped: await readSkippedOfDay(day) };
    await day.playUntil('10:01');

    expect(whileDryer).toEqual({
      now: 'Chores: Laundry, running',
      skipped: ['Laundry: Skipped by you'],
    });
    expect(await readSkippedOfDay(day)).toEqual(['Laundry: Skipped by you']);
    day.close();
  });

  it('holds "Laundry" after you stop the run while "Wash" is in the background, until it comes back', async () => {
    const laundry = toStepTask('Laundry', [
      ['Load washer', 5],
      ['Wash', 10, 'background'],
      ['Load dryer', 5],
    ]);
    const vacuum = toStepTask('Vacuum', [['Vacuum', 20]]);
    const day = await startViewRun([laundry, vacuum], { tasks: [laundry, vacuum] });
    await day.send({ type: 'stepSkipped' });
    await day.playUntil('07:05');

    await day.send({ type: 'stopConfirmed' });
    const afterStop = await readSkippedOfDay(day);
    await day.playUntil('07:11');

    expect(day.ends).toHaveLength(1);
    expect(afterStop).toEqual(['Laundry: Skipped by you']);
    expect(day.now).toBe('Morning routine: Laundry, running');
    expect(await readSkippedOfDay(day)).toEqual([]);
    day.close();
  });

  it('holds "Laundry" when you skip "Wash" while it runs in the background', async () => {
    const laundry = toLaundry();
    const runStore = toRunStore();
    const routines = { Housework: [laundry, toStepTask('Vacuum', [['Vacuum', 40]])] };
    const { actor } = await openRunAt('09:00', routines, runStore);
    await startRoutine(actor, 'Housework');
    await playUntil('09:10');

    endByHand(actor, 'backgroundSkipped');
    await vi.advanceTimersByTimeAsync(0);

    expect(await readSkippedList({ tasks: [laundry], ends: [], runStore })).toEqual([
      'Laundry: Skipped by you',
    ]);
    actor.stop();
  });
});
