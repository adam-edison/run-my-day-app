import { describe, expect, it } from 'vitest';

import { toJoinRequests } from '../../src/task-view-picker/task-view-order.helpers';
import { toView } from '../_fixtures/routine/routine-views';
import { toNewYorkContext, toViewTask } from '../_fixtures/task-view/view-tasks';

describe('the manual order of a view with a limit', () => {
  it('gives Mop a place in the order of Chores, although a limit of 1 task hides it', () => {
    const dust = toViewTask({ title: 'Dust' });
    const mop = toViewTask({ title: 'Mop' });
    const chores = toView('Chores', {
      sorts: [{ property: 'manual', direction: 'ascending' }],
      manualOrder: [dust.id],
      limit: { unit: 'tasks', count: 1 },
    });
    const { labels } = toNewYorkContext('2026-12-16T15:00:00.000Z');

    const requests = toJoinRequests([chores], {
      tasks: [dust, mop],
      view: null,
      search: '',
      dayAndTimeHistory: [],
      deviceTimeZone: 'America/New_York',
      now: '2026-12-16T15:00:00.000Z',
      routineTaskIds: [],
      skippedTasks: [],
      labels,
    });

    expect(requests).toEqual([{ id: chores.id, taskIds: [mop.id] }]);
  });
});
