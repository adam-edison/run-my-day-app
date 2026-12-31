import { describe, expect, it } from 'vitest';

import type { PlannedView } from '../../src/block-run/block-plan.domain';
import {
  BlockPlayer,
  playToEnd,
  toLists,
  toPlan,
  toTitledView,
} from '../_fixtures/block-run/block-play';
import { toTask } from '../_fixtures/routine-editor/ready-routine-editor';

describe('the due dates of the tasks in a view of a block', () => {
  it('plays "Pay rent", due Friday, on Friday and on Saturday, but not on Wednesday', () => {
    const due = { date: '2026-12-18', time: null, isOptional: false };
    const tasks = [{ ...toTask('Pay rent', 60), due }, toTask('Answer email', 60)];
    const plan = toPlan([toTitledView('work', ['Pay', 'Answer'])]);

    const wednesday = playToEnd(plan, toLists(tasks, '2026-12-16T14:00:00.000Z'));
    const friday = playToEnd(plan, toLists(tasks, '2026-12-18T14:00:00.000Z'));
    const saturday = playToEnd(plan, toLists(tasks, '2026-12-19T14:00:00.000Z'));

    expect(wednesday).toEqual(['Answer email']);
    expect(friday.toSorted()).toEqual(['Answer email', 'Pay rent']);
    expect(saturday.toSorted()).toEqual(['Answer email', 'Pay rent']);
  });

  it('plays "Call bank" in the morning of the day on which it is due at 17:00', () => {
    const due = { date: '2026-12-16', time: '17:00', isOptional: false };
    const tasks = [{ ...toTask('Call bank', 60), due }];
    const plan = toPlan([toTitledView('work', ['Call'])]);

    const names = playToEnd(plan, toLists(tasks, '2026-12-16T14:00:00.000Z'));

    expect(names).toEqual(['Call bank']);
  });

  it('plays the overdue "Pay rent" again the next day after you skip it, but not again in the same block', () => {
    const due = { date: '2026-12-14', time: null, isOptional: false };
    const tasks = [{ ...toTask('Pay rent', 60), due }];
    const plan = toPlan([toTitledView('work', ['Pay'])], true);
    const today = new BlockPlayer(plan, toLists(tasks, '2026-12-16T14:00:00.000Z'));
    const tomorrow = new BlockPlayer(plan, toLists(tasks, '2026-12-17T14:00:00.000Z'));

    const before = today.stepName;
    today.skipTask();

    expect([before, today.stepName]).toEqual(['Pay rent', 'over']);
    expect(tomorrow.stepName).toBe('Pay rent');
  });

  it('plays the daily "Water plants" with "Keep them all" once in a block, when it is still overdue after you complete it', () => {
    const due = { date: '2026-12-14', time: null, isOptional: false };
    const repeat = {
      type: 'dueDates' as const,
      rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
      ifMissed: 'oweAll' as const,
      ends: { type: 'never' as const },
    };
    const plants = { ...toTask('Water plants', 60), due, repeat };
    const plan = toPlan([toTitledView('home', ['Water'])], true);
    const thursday = new BlockPlayer(plan, toLists([plants], '2026-12-17T14:00:00.000Z'));

    const before = thursday.stepName;
    thursday.finishStep();
    thursday.changeTask({ ...plants, due: { ...due, date: '2026-12-15' } });

    expect([before, thursday.stepName]).toEqual(['Water plants', 'over']);
  });

  it('plays "Answer email" and not the overdue "Pay rent" when the view sorts by title with a limit of 1 task', () => {
    const due = { date: '2026-12-14', time: null, isOptional: false };
    const tasks = [{ ...toTask('Pay rent', 60), due }, toTask('Answer email', 60)];
    const view: PlannedView = {
      id: crypto.randomUUID(),
      viewKey: 'work',
      query: {
        filter: { type: 'group', match: 'all', conditions: [] },
        sorts: [{ property: 'title', direction: 'ascending' }],
      },
      limit: { unit: 'tasks', count: 1 },
      routines: [],
    };
    const plan = toPlan([view]);

    const names = playToEnd(plan, toLists(tasks, '2026-12-16T14:00:00.000Z'));

    expect(names).toEqual(['Answer email']);
  });
});
