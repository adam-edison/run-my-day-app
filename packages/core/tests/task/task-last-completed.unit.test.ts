import { describe, expect, it } from 'vitest';

import { toLastCompletedAt } from '../../src/task/task-progress.helpers';

describe('the last completed time of a task', () => {
  it('takes the time of a new completion, and keeps the earlier time for a task already Done or not Done', () => {
    const earlier = '2026-12-09T15:00:00.000Z';
    const now = '2026-12-16T15:00:00.000Z';

    expect([
      toLastCompletedAt({ status: 'ready', lastCompletedAt: earlier }, 'done', now),
      toLastCompletedAt({ status: 'done', lastCompletedAt: earlier }, 'done', now),
      toLastCompletedAt({ status: 'ready', lastCompletedAt: earlier }, 'started', now),
      toLastCompletedAt({ status: 'started', lastCompletedAt: null }, 'ready', now),
    ]).toEqual([now, earlier, earlier, null]);
  });
});
