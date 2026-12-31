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
import { toTabata } from '../_fixtures/routine-run/tabata';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('"Tabata", stopped in round 3, whose "Round" you change to 2 loops', () => {
  it('has "Work" and "Rest" done at once when a block plays its routine', async () => {
    const tabata = toTabata(2, { work: 3, rest: 2 });
    const routine = toRoutine('Training', [tabata]);
    const day = new CalendarDay({
      tasks: [tabata],
      routines: [routine],
      blocks: [toTestBlock('Workout', { entries: toEntries([routine]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Workout', ['09:00', '10:00'])]),
    });

    await day.openAt('09:00');

    expect(day.stepsAhead).toEqual(['Tabata']);
    expect(day.readTask('Tabata')?.steps.map(({ title, status }) => [title, status])).toEqual([
      ['Work', 'done'],
      ['Rest', 'done'],
      ['Set break', 'ready'],
    ]);
    day.close();
  });

  it('is done at once in a view when no step has a loop left, and "Stretch" plays', async () => {
    const tabata = toTabata(2, { work: 3, rest: 2 });
    const rounds = { ...tabata, steps: tabata.steps.filter(({ groupId }) => groupId !== null) };
    const day = new CalendarDay({
      tasks: [rounds, toTask('Stretch', 600)],
      taskViews: [toViewOf('Train', ['Tabata', 'Stretch'])],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Workout', ['09:00', '10:00'])]),
    });
    const entries = toEntries(day.lists.taskViews);
    day.lists = { ...day.lists, blocks: [toTestBlock('Workout', { entries })] };

    await day.openAt('09:00');

    expect(day.now).toBe('Workout: Stretch, running');
    expect(day.readTask('Tabata')?.status).toBe('done');
    day.close();
  });

  it('is done at once when the block has nothing else to play', async () => {
    const tabata = toTabata(2, { work: 3, rest: 2 });
    const rounds = { ...tabata, steps: tabata.steps.filter(({ groupId }) => groupId !== null) };
    const routine = toRoutine('Training', [rounds]);
    const day = new CalendarDay({
      tasks: [rounds],
      routines: [routine],
      blocks: [toTestBlock('Workout', { entries: toEntries([routine]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Workout', ['09:00', '10:00'])]),
    });

    await day.openAt('09:00');
    await day.playUntil('09:10');

    expect(day.now).toBe('nothing runs');
    expect(day.readTask('Tabata')?.status).toBe('done');
    day.close();
  });
});
