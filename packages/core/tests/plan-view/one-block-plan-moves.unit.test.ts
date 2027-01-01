import { describe, expect, it } from 'vitest';

import { toTestBlock } from '../_fixtures/block/test-block';
import { toEntries, toViewOf } from '../_fixtures/block-run/calendar-day';
import { timed } from '../_fixtures/day-timeline/utc-day';
import {
  openBlockMonth,
  openBlockPlan,
  readBlockWeek,
} from '../_fixtures/plan-view/one-block-plan';
import { openPlanView, toDatedTask } from '../_fixtures/plan-view/plan-days';
import { toRoutine, toTask } from '../_fixtures/routine-editor/ready-routine-editor';

describe('moving in the plan of one block', () => {
  it('moves Week by 7 days, and stops at the last day that was read', () => {
    const focus = toTestBlock('Focus');
    const input = { now: '2026-03-04T08:00', events: [], blocks: [focus], daysAhead: 14 };

    const pages = [1, 2, 9].map(move => openBlockPlan(input, focus, { move }));

    expect(
      pages.map(({ title, move, canMoveBack, canMoveForward }) => [
        title,
        move,
        canMoveBack,
        canMoveForward,
      ])
    ).toEqual([
      ['Mar 11 2026 to Mar 17 2026', 1, true, true],
      ['Mar 18 2026 to Mar 24 2026', 2, true, false],
      ['Mar 18 2026 to Mar 24 2026', 2, true, false],
    ]);
    expect(readBlockWeek(openBlockPlan(input, focus, { move: 2 }))).toEqual([
      'Wed 18 | Not on this day',
    ]);
  });

  it('moves Month by 5 weeks, and chooses the first day there', () => {
    const focus = toTestBlock('Focus');
    const input = { now: '2026-03-04T08:00', events: [], blocks: [focus], daysAhead: 40 };

    const { page, openCells, chosen } = openBlockMonth(input, focus, { move: 1 });

    expect(page).toMatchObject({
      title: 'Apr 6 2026 to May 10 2026',
      canMoveBack: true,
      canMoveForward: false,
    });
    expect(chosen.title).toBe('Monday, Apr 6');
    expect(openCells.map(({ id }) => id).at(-1)).toBe('2026-04-13');
  });

  it('starts Month on the first day of the week in your settings', () => {
    const focus = toTestBlock('Focus');
    const sunday = {
      effectiveFrom: '2026-01-01T00:00:00.000Z',
      dayStartsAt: '04:00',
      timeZoneMode: 'fixed' as const,
      timeZone: 'UTC',
      firstDayOfWeek: 'sunday' as const,
    };
    const input = {
      now: '2026-03-04T08:00',
      events: [],
      blocks: [focus],
      dayAndTimeHistory: [sunday],
    };

    const { page, weekdays } = openBlockMonth(input, focus);

    expect(page.title).toBe('Mar 1 2026 to Apr 4 2026');
    expect(weekdays).toEqual(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
  });
});

describe('the work in the plan of one block', () => {
  it('leaves out a task that fits in an earlier block, and is over by the same minutes as the plan view', () => {
    const vacuum = toDatedTask('Vacuum', 15, '2026-03-02');
    const dust = toDatedTask('Dust', 25, '2026-03-02');
    const home = toRoutine('Cleaning', [vacuum, dust]);
    const early = toTestBlock('Early', { entries: toEntries([home]) });
    const late = toTestBlock('Late', { entries: toEntries([home]) });
    const input = {
      now: '2026-03-02T06:00',
      daysAhead: 2,
      events: [
        timed('Early', '2026-03-02T09:00', '2026-03-02T09:15'),
        timed('Late', '2026-03-03T09:00', '2026-03-03T09:15'),
      ],
      blocks: [early, late],
      routines: [home],
      tasks: [vacuum, dust],
    };

    const [inPlanView] = openPlanView(input, 'day', 1).days[0]?.blocks ?? [];

    expect(readBlockWeek(openBlockPlan(input, late))).toEqual([
      'Today 2 | Not on this day',
      'Tue 3 | 9:00 | 25 min of 15 min | over by 10',
      '- Cleaning, 15 min of 25 min',
      'Wed 4 | Not on this day',
    ]);
    expect(inPlanView).toMatchObject({ overMinutes: 10 });
  });

  it('counts all the work of a running block against the time that is left', () => {
    const vacuum = toDatedTask('Vacuum', 50, '2026-03-02');
    const dust = toDatedTask('Dust', 15, '2026-03-02');
    const floors = toRoutine('Floors', [vacuum]);
    const shelves = toRoutine('Shelves', [dust]);
    const housework = toTestBlock('Housework', { entries: toEntries([floors, shelves]) });
    const input = {
      now: '2026-03-02T09:20',
      daysAhead: 2,
      events: [timed('Housework', '2026-03-02T09:00', '2026-03-02T10:00')],
      blocks: [housework],
      routines: [floors, shelves],
      tasks: [vacuum, dust],
    };

    expect(readBlockWeek(openBlockPlan(input, housework)).slice(0, 3)).toEqual([
      'Today 2 | 9:00 | 1 h 5 min of 40 min left | over by 25',
      '- Floors, 40 min of 50 min',
      '- Shelves, 15 min, does not fit',
    ]);
  });

  it('names a routine that the block does not reach once, and leaves the rest of a started routine in its row', () => {
    const cooking = [toTask('Cook', 1200), toTask('Wash up', 600)];
    const cleaning = [toTask('Sweep', 300), toTask('Mop', 600)];
    const dinner = toRoutine('Dinner', cooking);
    const floors = toRoutine('Floors', cleaning);
    const evening = toTestBlock('Evening', { entries: toEntries([dinner, floors]) });
    const input = {
      now: '2026-03-02T08:00',
      daysAhead: 2,
      events: [timed('Evening', '2026-03-02T19:00', '2026-03-02T19:25')],
      blocks: [evening],
      routines: [dinner, floors],
      tasks: [...cooking, ...cleaning],
    };

    expect(readBlockWeek(openBlockPlan(input, evening)).slice(0, 3)).toEqual([
      'Today 2 | 19:00 | 45 min of 25 min | over by 20',
      '- Dinner, 25 min of 30 min',
      '- Floors, 15 min, does not fit',
    ]);
  });

  it('names the routine of a routine row, and the task of a task row', () => {
    const stretch = toTask('Stretch', 600);
    const stretching = toRoutine('Stretch routine', [stretch]);
    const calls = toViewOf('Calls', ['Call bank']);
    const bank = toTask('Call bank', 300);
    const morning = toTestBlock('Morning', { entries: toEntries([stretching, calls]) });
    const input = {
      now: '2026-03-02T06:00',
      events: [timed('Morning', '2026-03-02T07:00', '2026-03-02T08:00')],
      blocks: [morning],
      routines: [stretching],
      taskViews: [calls],
      tasks: [stretch, bank],
    };

    const [start] = openBlockMonth(input, morning).chosen.starts;

    expect(start?.rows).toMatchObject([
      { title: 'Stretch routine', routineId: stretching.id, taskId: null },
      { title: 'Call bank', routineId: null, taskId: bank.id },
    ]);
  });
});
