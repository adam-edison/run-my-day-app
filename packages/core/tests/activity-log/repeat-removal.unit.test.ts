import { describe, expect, it } from 'vitest';

import type { ActivityEvent } from '../../src/activity-log/activity-log.domain';
import { toRepeatBeforeRemoval } from '../../src/activity-log/repeat-removal.helpers';
import { keepCompletions } from '../../src/task/repeat-completions.helpers';
import { toRepeatText } from '../../src/task/repeat-text.helpers';

const repeat = {
  type: 'dueDates' as const,
  rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
  ends: { type: 'afterCount' as const, count: 3, completedCount: 1 },
};

const removal = {
  id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
  occurredAt: '2026-12-16T15:05:00.000Z',
  itemType: 'task',
  eventType: 'edited',
  itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
  changes: { repeat: { old: repeat, new: null } },
} satisfies ActivityEvent;

describe('removing the daily repeat for Antibiotics after one completion', () => {
  it('shows 3 times, 1 done, and 2 left when undo brings the repeat back from History', () => {
    const restored = keepCompletions(toRepeatBeforeRemoval([removal], null), repeat);

    expect(restored && toRepeatText(restored)).toBe('daily, 3 times · 1 done, 2 left');
  });

  it('shows 3 times, 0 done, and 3 left when a new repeat is added after removing the old one', () => {
    const added = keepCompletions(null, repeat);

    expect(added && toRepeatText(added)).toBe('daily, 3 times · 0 done, 3 left');
  });
});
