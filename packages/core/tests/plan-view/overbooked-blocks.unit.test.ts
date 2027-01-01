import { describe, expect, it } from 'vitest';

import { firstBlockProgress } from '../../src/block-run/block-progress.helpers';
import { toTestBlock } from '../_fixtures/block/test-block';
import { toEntries, toViewOf } from '../_fixtures/block-run/calendar-day';
import { timed } from '../_fixtures/day-timeline/utc-day';
import { openPlanView, readOverbooked, toDatedTask } from '../_fixtures/plan-view/plan-days';
import { toTask } from '../_fixtures/routine-editor/ready-routine-editor';

describe('the overbooked blocks of the plan view', () => {
  it('lists "Errands" on Mar 2 and "Garden" on Mar 8, and not the blocks with enough time or "Cleaning" on Mar 9', () => {
    const errands = toViewOf('Errands', ['Buy stamps', 'Return the book']);
    const calls = toViewOf('Calls', ['Call bank']);
    const books = toViewOf('Books', ['Read a chapter']);
    const garden = toViewOf('Garden', ['Rake leaves']);
    const cleaning = toViewOf('Cleaning', ['Mop']);

    const page = openPlanView(
      {
        now: '2026-03-02T06:00',
        daysAhead: 14,
        events: [
          timed('Errands', '2026-03-02T10:00', '2026-03-02T10:20'),
          timed('Evening', '2026-03-02T19:00', '2026-03-02T20:00'),
          timed('Reading', '2026-03-03T19:00', '2026-03-03T20:00'),
          timed('Garden', '2026-03-08T10:00', '2026-03-08T10:20'),
          timed('Cleaning', '2026-03-09T10:00', '2026-03-09T10:20'),
        ],
        blocks: [
          toTestBlock('Errands', { entries: toEntries([errands]) }),
          toTestBlock('Evening', { entries: toEntries([calls]) }),
          toTestBlock('Reading', { entries: toEntries([books]) }),
          toTestBlock('Garden', { entries: toEntries([garden]) }),
          toTestBlock('Cleaning', { entries: toEntries([cleaning]) }),
        ],
        taskViews: [errands, calls, books, garden, cleaning],
        tasks: [
          toTask('Buy stamps', 1020),
          toTask('Return the book', 900),
          toTask('Call bank', 900),
          toTask('Read a chapter', 600),
          toTask('Rake leaves', 1500),
          toTask('Mop', 1500),
        ],
      },
      'overbooked'
    );

    expect(readOverbooked(page)).toEqual([
      'Monday, Mar 2 | 10:00 Errands | 12',
      'Sunday, Mar 8 | 10:00 Garden | 5',
    ]);
    expect(page).toMatchObject({
      title: 'Blocks with too much work',
      canMoveBack: false,
      canMoveForward: false,
      readUntilText: null,
    });
  });

  it.each([
    { daysAhead: 7, text: 'No block has too much work in the next 7 days.', readUntilText: null },
    {
      daysAhead: 6,
      text: 'No block has too much work.',
      readUntilText: 'Your calendar has been read until Sunday, Mar 8 at 6:00.',
    },
  ])(
    'says "$text" when the calendar has been read $daysAhead days ahead and every block has enough time',
    ({ daysAhead, text, readUntilText }) => {
      const page = openPlanView(
        {
          now: '2026-03-02T06:00',
          daysAhead,
          events: [timed('Focus', '2026-03-02T10:00', '2026-03-02T11:00')],
          blocks: [toTestBlock('Focus')],
        },
        'overbooked'
      );

      expect(page).toMatchObject({ days: [], emptyText: text, readUntilText });
    }
  );

  it('shows only the days that were read, and until when, with a read window of 48 hours', () => {
    const home = toViewOf('Home', ['Vacuum']);
    const entries = toEntries([home]);

    const page = openPlanView(
      {
        now: '2026-03-02T06:00',
        daysAhead: 2,
        events: [timed('Morning', '2026-03-03T07:00', '2026-03-03T07:30')],
        blocks: [toTestBlock('Morning', { entries })],
        taskViews: [home],
        tasks: [toTask('Vacuum', 2400)],
      },
      'overbooked'
    );

    expect(readOverbooked(page)).toEqual(['Tuesday, Mar 3 | 7:00 Morning | 10']);
    expect(page.readUntilText).toBe('Your calendar has been read until Wednesday, Mar 4 at 6:00.');
  });

  it('leaves out an overbooked block that has ended', () => {
    const home = toViewOf('Home', ['Vacuum']);
    const entries = toEntries([home]);

    const page = openPlanView(
      {
        now: '2026-03-02T09:00',
        events: [timed('Morning', '2026-03-02T07:00', '2026-03-02T07:30')],
        blocks: [toTestBlock('Morning', { entries })],
        taskViews: [home],
        tasks: [toTask('Vacuum', 2400)],
      },
      'overbooked'
    );

    expect(page.days).toEqual([]);
  });

  it('lists a running block as on now, until the work that is left fits', () => {
    const home = toViewOf('Home', ['Vacuum', 'Dust']);
    const housework = toTestBlock('Housework', { entries: toEntries([home]) });
    const vacuum = toDatedTask('Vacuum', 50, '2026-03-02');
    const input = {
      now: '2026-03-02T09:20',
      events: [timed('Housework', '2026-03-02T09:00', '2026-03-02T10:00')],
      blocks: [housework],
      taskViews: [home],
      tasks: [vacuum, toDatedTask('Dust', 15, '2026-03-02')],
    };
    const onNow = {
      eventId: 'Housework 2026-03-02T09:00',
      blockId: housework.id,
      plan: null,
      progress: firstBlockProgress,
    };
    const progress = { ...firstBlockProgress, hasPassPlayed: true, outTaskIds: [vacuum.id] };

    const before = openPlanView({ ...input, blocksOnNow: [onNow] }, 'overbooked');
    const after = openPlanView({ ...input, blocksOnNow: [{ ...onNow, progress }] }, 'overbooked');

    expect(readOverbooked(before)).toEqual(['Monday, Mar 2 | 9:00 Housework | 25']);
    expect(before.days[0]?.blocks[0]?.isNow).toBe(true);
    expect(after.days).toEqual([]);
  });

  it('lists an overbooked block that goes on into the next day under both days', () => {
    const home = toViewOf('Home', ['Sort photos']);
    const entries = toEntries([home]);

    const page = openPlanView(
      {
        now: '2026-03-02T09:00',
        events: [timed('Night', '2026-03-02T23:00', '2026-03-03T05:00')],
        blocks: [toTestBlock('Night', { entries })],
        taskViews: [home],
        tasks: [toTask('Sort photos', 22_200)],
      },
      'overbooked'
    );

    expect(readOverbooked(page)).toEqual([
      'Monday, Mar 2 | 23:00 Night | 10',
      'Tuesday, Mar 3 | 23:00 Night | 10',
    ]);
  });

  it('leaves out a block that repeats its list when the list fits once', () => {
    const home = toViewOf('Home', ['Stretch']);
    const entries = toEntries([home]);

    const page = openPlanView(
      {
        now: '2026-03-02T06:00',
        events: [timed('Breaks', '2026-03-02T10:00', '2026-03-02T10:20')],
        blocks: [toTestBlock('Breaks', { entries, isRepeating: true })],
        taskViews: [home],
        tasks: [toTask('Stretch', 1200)],
      },
      'overbooked'
    );

    expect(page.days).toEqual([]);
  });

  it('leaves out a later block whose task is done in an earlier block', () => {
    const home = toViewOf('Home', ['Vacuum']);
    const entries = toEntries([home]);

    const page = openPlanView(
      {
        now: '2026-03-02T06:00',
        events: [
          timed('Morning', '2026-03-02T07:00', '2026-03-02T08:00'),
          timed('Short', '2026-03-03T07:00', '2026-03-03T07:15'),
        ],
        blocks: [toTestBlock('Morning', { entries }), toTestBlock('Short', { entries })],
        taskViews: [home],
        tasks: [toTask('Vacuum', 2400)],
      },
      'overbooked'
    );

    expect(page.days).toEqual([]);
  });
});
