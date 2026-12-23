import { describe, expect, it } from 'vitest';

import { toFillPercent, toRunPillTime } from '../../src/routine-run/routine-run';

describe('the time on the running pill', () => {
  it('shows 2:12 left of a 10 min step, spoken as 2 minutes 12 seconds left, with 22% of the water left', () => {
    const state = {
      steps: [{ estimateSeconds: 600 }],
      currentIndex: 0,
      currentEndsAt: 600_000,
      pausedAt: null,
      isOvertime: false,
    };

    expect(toRunPillTime(state, 468_000)).toEqual({
      text: '2:12',
      label: '2 minutes 12 seconds left',
      fillPercent: 22,
    });
  });

  it('shows Paused in place of the time, with the water left at the pause', () => {
    const state = {
      steps: [{ estimateSeconds: 600 }],
      currentIndex: 0,
      currentEndsAt: 600_000,
      pausedAt: 300_000,
      isOvertime: false,
    };

    expect(toRunPillTime(state, 900_000)).toEqual({
      text: 'Paused',
      label: 'paused',
      fillPercent: 50,
    });
  });

  it('shows +2:15 overtime with no water left', () => {
    const state = {
      steps: [{ estimateSeconds: 600 }],
      currentIndex: 0,
      currentEndsAt: 600_000,
      pausedAt: null,
      isOvertime: true,
    };

    expect(toRunPillTime(state, 735_000)).toEqual({
      text: '+2:15',
      label: '2 minutes 15 seconds overtime',
      fillPercent: 0,
    });
  });
});

describe('the water level of a step', () => {
  it('fills 25% when 30 s of a 2 min step are left', () => {
    expect(toFillPercent(30_000, 120_000)).toBe(25);
  });

  it('stays empty for a step with no length', () => {
    expect(toFillPercent(0, 0)).toBe(0);
  });

  it('stays full when the time left is longer than the step', () => {
    expect(toFillPercent(150_000, 120_000)).toBe(100);
  });
});
