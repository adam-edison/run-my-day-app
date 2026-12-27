import { describe, expect, it } from 'vitest';

import { toCompletionRecord } from '../../src/task/completion-record.helpers';

describe('the completion record of a task', () => {
  it('takes the time and the earlier status, counts 1 more, and sets the postpone count to 0 on a new completion, and stays the same for a task already Done or not Done', () => {
    const earlier = '2026-12-09T15:00:00.000Z';
    const now = '2026-12-16T15:00:00.000Z';
    const saved = { lastCompletedAt: earlier, completionCount: 4 };
    const done = { ...saved, statusBeforeDone: 'started' as const };
    const never = { lastCompletedAt: null, completionCount: 0 };

    expect([
      toCompletionRecord({ status: 'ready', ...saved }, 'done', now),
      toCompletionRecord({ status: 'done', ...done }, 'done', now),
      toCompletionRecord({ status: 'ready', ...saved }, 'started', now),
      toCompletionRecord({ status: 'started', ...never }, 'ready', now),
    ]).toEqual([
      { lastCompletedAt: now, completionCount: 5, postponeCount: 0, statusBeforeDone: 'ready' },
      done,
      saved,
      never,
    ]);
  });
});
