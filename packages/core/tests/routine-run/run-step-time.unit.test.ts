import { describe, expect, it } from 'vitest';

import { toStepTimeText } from '../../src/routine-run/routine-run';

describe('the time of the current step in the list of steps', () => {
  it('shows 0:12 left when 12 s of the step remain', () => {
    const state = { currentEndsAt: 20_000, pausedAt: null, isOvertime: false };

    expect(toStepTimeText(state, 8_000)).toBe('0:12 left');
  });

  it('keeps the time left at the pause while the run is paused', () => {
    const state = { currentEndsAt: 20_000, pausedAt: 5_000, isOvertime: false };

    expect(toStepTimeText(state, 60_000)).toBe('0:15 left');
  });

  it('shows +0:05 when the step is 5 s into overtime', () => {
    const state = { currentEndsAt: 20_000, pausedAt: null, isOvertime: true };

    expect(toStepTimeText(state, 25_000)).toBe('+0:05');
  });
});
