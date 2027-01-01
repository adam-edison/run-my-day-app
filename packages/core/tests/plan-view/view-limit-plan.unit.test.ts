import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toTestBlock } from '../_fixtures/block/test-block';
import {
  CalendarDay,
  toCalendarRead,
  toEntries,
  toViewOf,
} from '../_fixtures/block-run/calendar-day';
import { toTimedEvent } from '../_fixtures/block-run/timed-events';
import { timed } from '../_fixtures/day-timeline/utc-day';
import { readPlanDay, readRunningPlan } from '../_fixtures/plan-view/plan-days';
import { toRoutine, toTask } from '../_fixtures/routine-editor/ready-routine-editor';

const tenMinutes = { unit: 'minutes' as const, count: 10 };

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the plan of a view with a limit', () => {
  it('plans 10 min of "Buy milk", then "Reply to Sam", and the other 5 min in the next place of the view', () => {
    const errands = { ...toViewOf('Errands', ['Buy milk']), limit: tenMinutes };
    const email = toViewOf('Email', ['Reply']);

    const rows = readPlanDay({
      now: '2026-03-02T06:00',
      events: [timed('Work', '2026-03-02T09:00', '2026-03-02T10:00')],
      blocks: [toTestBlock('Work', { entries: toEntries([errands, email, errands]) })],
      taskViews: [errands, email],
      tasks: [toTask('Buy milk', 900), toTask('Reply to Sam', 300)],
    });

    expect(rows).toEqual([
      '9:00 Work | 20 min of 1 h',
      '- Buy milk, 10 min of 15 min',
      '- Reply to Sam, 5 min',
      '- Buy milk, 5 min',
    ]);
  });

  it('plans 1 of the 2 tasks when the limit is 1 task, and the other task in the next block', () => {
    const email = { ...toViewOf('Email', ['Reply']), limit: { unit: 'tasks' as const, count: 1 } };
    const entries = toEntries([email]);

    const rows = readPlanDay({
      now: '2026-03-02T06:00',
      events: [
        timed('Work', '2026-03-02T09:00', '2026-03-02T10:00'),
        timed('Evening', '2026-03-02T19:00', '2026-03-02T20:00'),
      ],
      blocks: [toTestBlock('Work', { entries }), toTestBlock('Evening', { entries })],
      taskViews: [email],
      tasks: [toTask('Reply to boss', 600), toTask('Reply to Teo', 600)],
    });

    expect(rows).toEqual([
      '9:00 Work | 10 min of 1 h',
      '- Reply to boss, 10 min',
      '19:00 Evening | 10 min of 1 h',
      '- Reply to Teo, 10 min',
    ]);
  });

  it('counts the whole routine that has the view, with the view only up to its limit', () => {
    const milk = toTask('Buy milk', 900);
    const bed = toTask('Make bed', 300);
    const shower = toTask('Shower', 600);
    const errands = { ...toViewOf('Errands', ['Buy milk']), limit: tenMinutes, tasks: [milk] };
    const morning = toRoutine('Morning routine', [bed, errands, shower]);

    const rows = readPlanDay({
      now: '2026-03-02T06:00',
      events: [timed('Morning', '2026-03-02T07:00', '2026-03-02T07:20')],
      blocks: [toTestBlock('Morning', { entries: toEntries([morning]) })],
      routines: [morning],
      tasks: [bed, milk, shower],
    });

    expect(rows).toEqual([
      '7:00 Morning | 20 min of 20 min | over by 5',
      '- Morning routine, 20 min of 25 min',
    ]);
  });

  it('counts the time that a running view has already used', async () => {
    const tasks = [toTask('Buy milk', 900), toTask('Reply to Sam', 300)];
    const errands = { ...toViewOf('Errands', ['Buy milk']), limit: tenMinutes };
    const email = toViewOf('Email', ['Reply']);
    const day = new CalendarDay({
      tasks,
      taskViews: [errands, email],
      blocks: [toTestBlock('Work', { entries: toEntries([errands, email]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Work', ['09:00', '10:00'])]),
    });

    await day.openAt('09:00');
    await day.playUntil('09:04');
    const plan = readRunningPlan(day, '2026-12-28T09:04');
    day.close();

    expect(plan).toEqual([
      '9:00 Work | 11 min of 1 h | now',
      '- Buy milk, 6 min of 11 min',
      '- Reply to Sam, 5 min',
    ]);
  });
});
