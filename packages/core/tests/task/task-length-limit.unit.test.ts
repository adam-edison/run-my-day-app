import { describe, expect, it } from 'vitest';

import { isTaskTooLong } from '../../src/task/task-estimate.helpers';

describe('task length limit', () => {
  it('accepts the Road trip task at 24 hours and refuses it at 9 loops of Rest', () => {
    const drive = { title: 'Drive', estimateSeconds: 72_000, loopCount: 1, groupId: null };
    const rest = { title: 'Rest', estimateSeconds: 1800, loopCount: 8, groupId: null };
    const longerRest = { ...rest, loopCount: 9 };

    expect(isTaskTooLong([drive, rest])).toBe(false);
    expect(isTaskTooLong([drive, longerRest])).toBe(true);
  });

  it('accepts a task of 24 h 00 m 00 s', () => {
    const steps = [
      { estimateSeconds: 86_000, loopCount: 1, groupId: null },
      { estimateSeconds: 400, loopCount: 1, groupId: null },
    ];

    expect(isTaskTooLong(steps)).toBe(false);
  });

  it('refuses a task of 24 h 00 m 01 s', () => {
    const steps = [
      { estimateSeconds: 86_000, loopCount: 1, groupId: null },
      { estimateSeconds: 401, loopCount: 1, groupId: null },
    ];

    expect(isTaskTooLong(steps)).toBe(true);
  });
});
