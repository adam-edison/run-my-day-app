import { describe, expect, it } from 'vitest';

import { firstBlockProgress } from '../../src/block-run/block-progress.helpers';
import { toTestBlock } from '../_fixtures/block/test-block';
import { toEntries, toViewOf } from '../_fixtures/block-run/calendar-day';
import { timed } from '../_fixtures/day-timeline/utc-day';
import {
  openPlanView,
  readPlanDay,
  toDatedTask,
  toEveryWeekTask,
} from '../_fixtures/plan-view/plan-days';
import { toRoutine, toTask } from '../_fixtures/routine-editor/ready-routine-editor';

describe('the examples of the plan view', () => {
  it('shows Mon Mar 2 to Wed Mar 4 in the week, with no forward, and stops the days at Wed Mar 4, with a read window of 48 hours', () => {
    const input = { now: '2026-03-02T09:00', events: [], daysAhead: 2 };

    const week = openPlanView(input, 'week');
    const days = [0, 1, 2, 3].map(move => openPlanView(input, 'day', move));

    expect(week.title).toBe('Week of Mar 2');
    expect(week.days.map(({ date }) => date)).toEqual(['2026-03-02', '2026-03-03', '2026-03-04']);
    expect(week.canMoveForward).toBe(false);
    expect(days.map(({ title, canMoveForward }) => [title, canMoveForward])).toEqual([
      ['Monday, Mar 2', true],
      ['Tuesday, Mar 3', true],
      ['Wednesday, Mar 4', false],
      ['Wednesday, Mar 4', false],
    ]);
  });

  it('plans 60 min in "Morning", over by 15 min, and lists "Calls routine" only in "Evening"', () => {
    const stretch = toTask('Stretch', 1200);
    const stretching = toRoutine('Stretch routine', [stretch]);
    const work = toViewOf('Work', ['Prep slides']);
    const bank = toTask('Call bank', 900);
    const calling = toRoutine('Calls routine', [bank]);

    const rows = readPlanDay({
      now: '2026-03-05T06:00',
      events: [
        timed('Morning', '2026-03-05T07:00', '2026-03-05T08:00'),
        timed('Evening', '2026-03-05T19:00', '2026-03-05T20:00'),
      ],
      blocks: [
        toTestBlock('Morning', { entries: toEntries([stretching, work, calling]) }),
        toTestBlock('Evening', { entries: toEntries([calling]) }),
      ],
      routines: [stretching, calling],
      taskViews: [work],
      tasks: [stretch, toTask('Prep slides', 2400), bank],
    });

    expect(rows).toEqual([
      '7:00 Morning | 1 h of 1 h | over by 15',
      '- Stretch routine, 20 min',
      '- Prep slides, 40 min',
      '19:00 Evening | 15 min of 1 h',
      '- Calls routine, 15 min',
    ]);
  });

  it('plans 10 min of 50 min in "Housework" on Monday and on Tuesday, each with its own task', () => {
    const tasks = [
      toEveryWeekTask('Vacuum', 10, '2026-03-02'),
      toEveryWeekTask('Dust', 10, '2026-03-03'),
      toEveryWeekTask('Mop', 10, '2026-03-04'),
      toEveryWeekTask('Bathroom', 10, '2026-03-05'),
      toEveryWeekTask('Windows', 10, '2026-03-06'),
    ];
    const cleaning = toRoutine('Weekday cleaning routine', tasks);
    const input = {
      now: '2026-03-02T06:00',
      events: [
        timed('Housework', '2026-03-02T09:00', '2026-03-02T10:00'),
        timed('Housework', '2026-03-03T09:00', '2026-03-03T10:00'),
      ],
      blocks: [toTestBlock('Housework', { bufferMinutes: 10, entries: toEntries([cleaning]) })],
      routines: [cleaning],
      tasks,
    };

    expect(readPlanDay(input)).toEqual([
      '9:00 Housework | 10 min of 50 min',
      '- Weekday cleaning routine, 10 min',
    ]);
    expect(readPlanDay(input, 1)).toEqual([
      '9:00 Housework | 10 min of 50 min',
      '- Weekday cleaning routine, 10 min',
    ]);
  });

  it('shows 3 min of 15 min of "Return the book" in "Errands", and the other 12 min in "Evening"', () => {
    const errands = toViewOf('Errands', ['Buy stamps', 'Return the book']);
    const entries = toEntries([errands]);

    const rows = readPlanDay({
      now: '2026-03-02T06:00',
      events: [
        timed('Errands', '2026-03-02T10:00', '2026-03-02T10:20'),
        timed('Evening', '2026-03-02T19:00', '2026-03-02T20:00'),
      ],
      blocks: [toTestBlock('Errands', { entries }), toTestBlock('Evening', { entries })],
      taskViews: [errands],
      tasks: [
        { ...toTask('Buy stamps', 1020), createdAt: '2026-02-01T08:00:00.000Z' },
        { ...toTask('Return the book', 900), createdAt: '2026-02-02T08:00:00.000Z' },
      ],
    });

    expect(rows).toEqual([
      '10:00 Errands | 20 min of 20 min',
      '- Buy stamps, 17 min',
      '- Return the book, 3 min of 15 min',
      '19:00 Evening | 12 min of 1 h',
      '- Return the book, 12 min',
    ]);
  });

  it('plans only "Mop" at 09:20 in "Housework", after Vacuum is done and you skipped Dust', () => {
    const home = toViewOf('Home', ['Vacuum', 'Dust', 'Mop']);
    const vacuum = { ...toDatedTask('Vacuum', 20, '2026-03-02'), status: 'done' as const };
    const dust = toDatedTask('Dust', 15, '2026-03-02');
    const mop = toDatedTask('Mop', 15, '2026-03-02');
    const housework = toTestBlock('Housework', { entries: toEntries([home]) });
    const event = timed('Housework', '2026-03-02T09:00', '2026-03-02T10:00');

    const rows = readPlanDay({
      now: '2026-03-02T09:20',
      events: [event],
      blocks: [housework],
      taskViews: [home],
      tasks: [vacuum, dust, mop],
      blocksOnNow: [
        {
          eventId: 'Housework 2026-03-02T09:00',
          blockId: housework.id,
          plan: null,
          progress: {
            ...firstBlockProgress,
            hasPassPlayed: true,
            completedTaskIds: [vacuum.id],
            outTaskIds: [dust.id],
          },
        },
      ],
    });

    expect(rows).toEqual(['9:00 Housework | 15 min of 1 h | now', '- Mop, 15 min']);
  });
});
