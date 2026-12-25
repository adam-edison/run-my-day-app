import { describe, expect, it } from 'vitest';

import { toShareDone } from '../../src/task/task';

describe('the done share of a task', () => {
  it.each([
    { statuses: [], share: 0 },
    { statuses: ['ready', 'ready'], share: 0 },
    { statuses: ['done', 'ready', 'ready', 'ready'], share: 0.25 },
    { statuses: ['done', 'done'], share: 1 },
  ] as const)('is $share when its steps are $statuses', ({ statuses, share }) => {
    const steps = statuses.map(status => ({ status }));

    expect(toShareDone(steps)).toBe(share);
  });
});
