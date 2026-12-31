import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toTestBlock } from '../_fixtures/block/test-block';
import {
  CalendarDay,
  toCalendarRead,
  toEntries,
  toViewOf,
} from '../_fixtures/block-run/calendar-day';
import { toTimedEvent } from '../_fixtures/block-run/timed-events';
import { toRoutineWithViews } from '../_fixtures/routine/routine-views';
import { toRoutine, toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import { toNewYorkContext } from '../_fixtures/task-view/view-tasks';

const limit = { unit: 'minutes' as const, count: 10 };

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a view with a limit of 10 minutes that ends while the app is closed', () => {
  it('stopped "Clean car" at 09:10, so "Shower" has 5 of its 10 minutes left at 09:15', async () => {
    const tasks = [toTask('Clean car', 1800), toTask('Shower', 600)];
    const errands = { ...toViewOf('Errands', ['Clean']), limit };
    const context = toNewYorkContext('2026-12-28T09:00:00.000Z');
    const routine = toRoutineWithViews('Morning routine', [errands, tasks[1]!], { tasks, context });
    const day = new CalendarDay({ tasks, routines: [routine], taskViews: [errands] });
    await day.openAt('09:00');
    await day.startRoutine(routine.id);
    await day.playUntil('09:04');
    day.close();

    await day.openAt('09:15');
    await day.playUntil('09:16');

    expect(day.now).toBe('Morning routine: Shower, running');
    expect((day.state.currentEndsAt - Date.now()) / 60_000).toBe(4);
    expect(day.readStep('Clean car')).toMatchObject({ status: 'interrupted', elapsedSeconds: 600 });
    day.close();
  });

  it('played "Buy milk" for 4 minutes and "Clean car" for 6, and the run is complete at 09:40', async () => {
    const tasks = [toTask('Buy milk', 240), toTask('Clean car', 1800)];
    const errands = { ...toViewOf('Errands', ['Buy', 'Clean']), limit };
    const context = toNewYorkContext('2026-12-28T09:00:00.000Z');
    const routine = toRoutineWithViews('Morning routine', [errands], { tasks, context });
    const day = new CalendarDay({ tasks, routines: [routine], taskViews: [errands] });
    await day.openAt('09:00');
    await day.startRoutine(routine.id);
    await day.playUntil('09:01');
    day.close();

    await day.openAt('09:40');
    await day.playUntil('09:41');

    expect(day.state.phase).toBe('complete');
    expect(day.readStep('Buy milk')).toMatchObject({ status: 'done' });
    expect(day.readStep('Clean car')).toMatchObject({ status: 'interrupted', elapsedSeconds: 360 });
    expect(day.ends).toMatchObject([{ endedAt: '2026-12-28T09:10:00.000Z' }]);
    day.close();
  });

  it('gave "Email" the last 50 minutes of "Work", which ended at 10:00', async () => {
    const tasks = [toTask('Clean car', 1800), toTask('Email', 7200)];
    const errands = { ...toViewOf('Errands', ['Clean']), limit };
    const mail = toViewOf('Mail', ['Email']);
    const day = new CalendarDay({
      tasks,
      taskViews: [errands, mail],
      blocks: [toTestBlock('Work', { entries: toEntries([errands, mail]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Work', ['09:00', '10:00'])]),
    });
    await day.openAt('09:00');
    await day.playUntil('09:05');
    day.close();

    await day.openAt('10:15');
    await day.playUntil('10:16');

    expect(day.now).toBe('nothing runs');
    expect(day.readStep('Clean car')).toMatchObject({ status: 'interrupted', elapsedSeconds: 600 });
    expect(day.readStep('Email')).toMatchObject({ status: 'interrupted', elapsedSeconds: 3000 });
    day.close();
  });

  it('stopped "Clean car" at 07:00, and "Morning" paused "Shower" at 07:05', async () => {
    const [car, shower, dress] = [
      toTask('Clean car', 1800),
      toTask('Shower', 1800),
      toTask('Dress', 600),
    ];
    const tasks = [car, shower, dress];
    const errands = { ...toViewOf('Errands', ['Clean']), limit };
    const context = toNewYorkContext('2026-12-28T06:50:00.000Z');
    const own = toRoutineWithViews('Housework', [errands, shower], { tasks, context });
    const dressing = toRoutine('Dressing', [dress]);
    const day = new CalendarDay({
      tasks,
      routines: [own, dressing],
      taskViews: [errands],
      blocks: [toTestBlock('Morning', { entries: toEntries([dressing]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:05', '07:30'])]),
    });
    await day.openAt('06:50');
    await day.startRoutine(own.id);
    await day.playUntil('06:52');
    day.close();

    await day.openAt('07:40');
    await day.playUntil('07:41');

    expect(day.now).toBe('Housework: Shower, paused');
    expect((day.state.currentEndsAt - (day.state.pausedAt ?? 0)) / 60_000).toBe(25);
    expect(day.readStep('Clean car')).toMatchObject({ status: 'interrupted', elapsedSeconds: 600 });
    day.close();
  });

  it('stopped "Clean car" at 07:00, also when you resume the run right after the app opens', async () => {
    const tasks = [toTask('Clean car', 1800), toTask('Shower', 1800), toTask('Dress', 600)];
    const errands = { ...toViewOf('Errands', ['Clean']), limit };
    const context = toNewYorkContext('2026-12-28T06:50:00.000Z');
    const own = toRoutineWithViews('Housework', [errands, tasks[1]!], { tasks, context });
    const dressing = toRoutine('Dressing', [tasks[2]!]);
    const day = new CalendarDay({
      tasks,
      routines: [own, dressing],
      taskViews: [errands],
      blocks: [toTestBlock('Morning', { entries: toEntries([dressing]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:05', '07:30'])]),
    });
    await day.openAt('06:50');
    await day.startRoutine(own.id);
    await day.playUntil('06:52');
    day.close();

    await day.openAt('07:40');
    await day.send({ type: 'resumed' });
    await day.playUntil('07:41');

    expect(day.now).toBe('Housework: Shower, running');
    expect(day.readStep('Clean car')).toMatchObject({ status: 'interrupted', elapsedSeconds: 600 });
    expect(day.readStep('Shower')).toMatchObject({ status: 'ready' });
    day.close();
  });
});
