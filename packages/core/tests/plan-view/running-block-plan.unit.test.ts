import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toTestBlock } from '../_fixtures/block/test-block';
import { CalendarDay, toCalendarRead, toEntries } from '../_fixtures/block-run/calendar-day';
import { toTimedEvent } from '../_fixtures/block-run/timed-events';
import { readRunningPlan, toEveryWeekTask } from '../_fixtures/plan-view/plan-days';
import { toRoutine, toTask } from '../_fixtures/routine-editor/ready-routine-editor';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the plan of the block that runs now', () => {
  it('leaves out what you did and skipped, and counts only the rest of the current task', async () => {
    const tasks = [toTask('Vacuum', 1200), toTask('Dust', 900), toTask('Mop', 900)];
    const cleaning = toRoutine('Cleaning', tasks);
    const housework = toTestBlock('Housework', { entries: toEntries([cleaning]) });
    const events = [toTimedEvent('event', 'Housework', ['09:00', '10:00'])];
    const day = new CalendarDay({
      tasks,
      routines: [cleaning],
      blocks: [housework],
      calendarRead: toCalendarRead(events),
    });

    await day.openAt('09:00');
    const plans = [readRunningPlan(day, '2026-12-28T09:00')];
    await day.playUntil('09:05');
    plans.push(readRunningPlan(day, '2026-12-28T09:05'));
    await day.playUntil('09:20');
    await day.send({ type: 'stepSkipped' });
    plans.push(readRunningPlan(day, '2026-12-28T09:20'));
    await day.playUntil('09:25');
    plans.push(readRunningPlan(day, '2026-12-28T09:25'));
    await day.playUntil('09:40');
    plans.push(readRunningPlan(day, '2026-12-28T09:40'));
    day.close();

    expect(plans).toEqual([
      ['9:00 Housework | 50 min of 1 h | now', '- Cleaning, 50 min'],
      ['9:00 Housework | 45 min of 1 h | now', '- Cleaning, 45 min'],
      ['9:00 Housework | 15 min of 1 h | now', '- Cleaning, 15 min'],
      ['9:00 Housework | 10 min of 1 h | now', '- Cleaning, 10 min'],
      ['9:00 Housework | 0 min of 1 h | now'],
    ]);
  });

  it('still plans the next repeats while a step takes longer than its estimate', async () => {
    const weekly = toEveryWeekTask('Squats', 10, '2026-12-28');
    const steps = weekly.steps.map(step => ({ ...step, waitForDone: true }));
    const squats = { ...weekly, extraCompletions: true, steps };
    const training = toRoutine('Training', [squats]);
    const entries = toEntries([training]);
    const day = new CalendarDay({
      tasks: [squats],
      routines: [training],
      blocks: [toTestBlock('Workout', { isRepeating: true, entries })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Workout', ['09:00', '09:30'])]),
    });

    await day.openAt('09:00');
    await day.playUntil('09:12');
    const plan = readRunningPlan(day, '2026-12-28T09:12');
    day.close();

    expect(plan).toEqual([
      '9:00 Workout | 18 min of 30 min | now',
      '- Training, 0 min',
      '- Training, 10 min',
      '- Training, 8 min of 10 min',
    ]);
  });

  it('is over by the minutes that you need more after an extension', async () => {
    const tasks = [toTask('Vacuum', 1500)];
    const cleaning = toRoutine('Cleaning', tasks);
    const events = [toTimedEvent('event', 'Housework', ['09:00', '09:30'])];
    const day = new CalendarDay({
      tasks,
      routines: [cleaning],
      blocks: [toTestBlock('Housework', { entries: toEntries([cleaning]) })],
      calendarRead: toCalendarRead(events),
    });
    await day.openAt('09:00');
    await day.playUntil('09:10');

    await day.send({ type: 'extended', addedSeconds: 600 });
    const plan = readRunningPlan(day, '2026-12-28T09:10');
    day.close();

    expect(plan).toEqual([
      '9:00 Housework | 20 min of 30 min | over by 5 | now',
      '- Cleaning, 20 min of 25 min',
    ]);
  });
});
