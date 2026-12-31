import { describe, expect, it } from 'vitest';

import {
  onRule,
  openPlan,
  planView,
  readRows,
  readWeek,
  toPlanInput,
  toPlanTask,
} from '../_fixtures/task-view-plan/plan-tasks';

const byTitle = { property: 'title', direction: 'ascending' } as const;

const chores = [
  toPlanTask(
    ['Dust', 10, '2026-12-23'],
    onRule({ frequency: 'daily', interval: 1, skipWeekends: false })
  ),
  toPlanTask(
    ['Mop', 10, '2026-12-25'],
    onRule({ frequency: 'weekly', interval: 1, days: ['friday'] })
  ),
  toPlanTask(
    ['Vacuum', 10, '2026-12-25'],
    onRule({ frequency: 'weekly', interval: 1, days: ['friday'] })
  ),
];

describe('the plan of a view with a limit', () => {
  it.each([
    { limit: { unit: 'tasks' as const, count: 1 }, friday: 'Dust | 10 min' },
    { limit: { unit: 'minutes' as const, count: 15 }, friday: 'Dust, Mop | 20 min' },
    { limit: null, friday: 'Dust, Mop, Vacuum | 30 min' },
  ])('shows "$friday" on Friday with the limit $limit', ({ limit, friday }) => {
    const view = { ...planView, sorts: [byTitle], limit };

    expect(readWeek(toPlanInput(chores, { view })).slice(0, 3)).toEqual([
      'Today 23 | Dust | 10 min',
      'Thu 24 | Dust | 10 min',
      `Fri 25 | ${friday}`,
    ]);
  });

  it('counts Clean closet without a due date on each day, and lists it once apart from the days', () => {
    const closet = toPlanTask(['Clean closet', 10, null]);
    const limit = { unit: 'minutes' as const, count: 15 };
    const view = { ...planView, sorts: [byTitle], limit };
    const input = toPlanInput([...chores, closet], { view });

    expect(readWeek(input).slice(1, 3)).toEqual([
      'Thu 24 | Dust | 10 min',
      'Fri 25 | Dust | 10 min',
    ]);
    expect(readRows(openPlan(input).anyDay)).toEqual(['Clean closet | 10 min']);
  });

  it('counts Clean closet with extra completions on Thursday too, and lists it only on Friday, when it is due', () => {
    const closet = {
      ...toPlanTask(['Clean closet', 10, '2026-12-25']),
      extraCompletions: true,
    };
    const dust = toPlanTask(['Dust', 10, '2026-12-24']);
    const limit = { unit: 'tasks' as const, count: 1 };
    const view = { ...planView, sorts: [byTitle], limit };
    const input = toPlanInput([dust, closet], { view });

    expect(readWeek(input).slice(1, 3)).toEqual([
      'Thu 24 |  | no time',
      'Fri 25 | Clean closet | 10 min',
    ]);
  });

  it('shows Paint of 45 minutes on its day with a limit of 15 minutes', () => {
    const limit = { unit: 'minutes' as const, count: 15 };
    const view = { ...planView, limit };
    const input = toPlanInput([toPlanTask(['Paint', 45, '2026-12-24'])], { view });

    expect(readWeek(input)[1]).toBe('Thu 24 | Paint | 45 min');
  });
});
