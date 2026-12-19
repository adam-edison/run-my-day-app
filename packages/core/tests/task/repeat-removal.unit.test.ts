import { describe, expect, it } from 'vitest';

import { keepCompletions } from '../../src/task/repeat-completions.helpers';
import { toRemovedRepeatChange, toRepeatBeforeEdit } from '../../src/task/repeat-removal.helpers';
import { toRepeatText } from '../../src/task/repeat-text.helpers';

const repeat = {
  type: 'dueDates' as const,
  ifMissed: 'oweAll' as const,
  rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
  ends: { type: 'afterCount' as const, count: 3, completedCount: 1 },
};

describe('removing the daily repeat for Antibiotics after one completion', () => {
  it('shows 3 times, 1 done, and 2 left when the removal is undone', () => {
    const { removedRepeat } = toRemovedRepeatChange(repeat, null);
    const previous = toRepeatBeforeEdit(null, removedRepeat ? [removedRepeat] : []);
    const restored = keepCompletions(previous, repeat);

    expect(restored && toRepeatText(restored)).toBe('daily, 3 times · 1 done, 2 left');
  });

  it('shows 3 times, 0 done, and 3 left when the end changed to Endless and back to 3 times before the removal is undone', () => {
    const endless = keepCompletions(repeat, { ...repeat, ends: { type: 'never' } });
    const startedOver = keepCompletions(endless, repeat);
    const { removedRepeat } = toRemovedRepeatChange(startedOver, null);
    const previous = toRepeatBeforeEdit(null, removedRepeat ? [removedRepeat] : []);
    const restored = keepCompletions(previous, repeat);

    expect(restored && toRepeatText(restored)).toBe('daily, 3 times · 0 done, 3 left');
  });

  it('shows 3 times, 0 done, and 3 left when a new repeat is added after removing the old one', () => {
    const added = keepCompletions(null, repeat);

    expect(added && toRepeatText(added)).toBe('daily, 3 times · 0 done, 3 left');
  });
});

describe('storing the removed repeat', () => {
  it('keeps the earlier removed repeat when a save leaves the task without a repeat', () => {
    expect(toRemovedRepeatChange(null, null)).toEqual({});
  });

  it('forgets the removed repeat when a save gives the task a repeat', () => {
    expect(toRemovedRepeatChange(null, repeat)).toEqual({ removedRepeat: null });
  });
});
