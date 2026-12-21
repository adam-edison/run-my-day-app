import { describe, expect, it } from 'vitest';

import { toRoutineEstimateSeconds } from '../../src/routine/routine-estimate.helpers';
import { stepLoopCountSchema } from '../../src/task/step-limits.domain';
import {
  toTaskEstimateSeconds,
  toTaskEstimateText,
  toTaskSummaryText,
} from '../../src/task/task-estimate.helpers';
import { stepRequestSchema } from '../../src/task/task-request.domain';

describe('step loops', () => {
  it('counts "10 push-ups", 2 min, x 3 loops as 6 min', () => {
    const steps = [{ estimateSeconds: 120, loopCount: 3, waitForDone: false, groupId: null }];

    expect(toTaskEstimateSeconds(steps)).toBe(360);
    expect(toTaskEstimateText(steps)).toBe('6 min');
  });

  it('counts a step with 1 loop as its own estimate', () => {
    const steps = [{ estimateSeconds: 120, loopCount: 1, waitForDone: false, groupId: null }];

    expect(toTaskEstimateSeconds(steps)).toBe(120);
  });

  it('adds each looped step to the task summary', () => {
    const steps = [
      { estimateSeconds: 300, loopCount: 12, waitForDone: false, groupId: null },
      { estimateSeconds: 30, loopCount: 2, waitForDone: false, groupId: null },
    ];

    expect(toTaskSummaryText(steps)).toBe('2 steps · 1 h 1 min');
  });

  it('counts the loops of a task step in a routine estimate', () => {
    const pushUps = {
      task: {
        groups: [],
        steps: [{ estimateSeconds: 120, loopCount: 3, waitForDone: false, groupId: null }],
      },
    };
    const squats = {
      task: {
        groups: [],
        steps: [{ estimateSeconds: 60, loopCount: 1, waitForDone: false, groupId: null }],
      },
    };

    expect(toRoutineEstimateSeconds([pushUps, squats])).toBe(420);
  });

  it('accepts "10 push-ups" with 999 loops', () => {
    const result = stepRequestSchema.safeParse({
      title: '10 push-ups',
      estimateSeconds: 120,
      loopCount: 999,
      waitForDone: false,
      groupId: null,
    });

    expect(result.success).toBe(true);
  });

  it('refuses "10 push-ups" with 1000 loops', () => {
    const result = stepLoopCountSchema.safeParse(1000);

    expect(result.error?.issues.map(issue => issue.message)).toEqual([
      'A step can loop at most 999 times.',
    ]);
  });

  it('refuses "10 push-ups" with 0 loops', () => {
    const result = stepLoopCountSchema.safeParse(0);

    expect(result.error?.issues.map(issue => issue.message)).toEqual(['Enter at least 1 loop.']);
  });

  it('refuses a loop count of 2.5', () => {
    const result = stepLoopCountSchema.safeParse(2.5);

    expect(result.success).toBe(false);
  });

  it('accepts a step request without a loop count', () => {
    const result = stepRequestSchema.safeParse({
      title: '10 push-ups',
      estimateSeconds: 120,
      groupId: null,
    });

    expect(result.success).toBe(true);
  });
});
