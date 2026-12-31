import { describe, expect, it } from 'vitest';

import { toLimitUseText, toTooLongRowLabel } from '../../src/task/limit-parts.messages';

describe('the text beside "Within the limit"', () => {
  it.each([
    { limit: { unit: 'minutes' as const, count: 15 }, used: 600, text: '10 of 15 min' },
    { limit: { unit: 'minutes' as const, count: 90 }, used: 90, text: '1 min 30 s of 90 min' },
    { limit: { unit: 'tasks' as const, count: 2 }, used: 2, text: '2 of 2 tasks' },
  ])('is "$text"', ({ limit, used, text }) => {
    expect(toLimitUseText({ limit, used })).toBe(text);
  });
});

describe('the label of a step that is longer than the limit', () => {
  it.each([
    {
      stepTitle: 'Shampoo the carpet',
      taskTitle: 'Cleaning for Thursday',
      label: 'Shampoo the carpet, Cleaning for Thursday, 25 min, longer than the limit',
    },
    { stepTitle: 'Mop', taskTitle: 'Mop', label: 'Mop, 25 min, longer than the limit' },
  ])('of $stepTitle in the task $taskTitle is "$label"', ({ stepTitle, taskTitle, label }) => {
    const step = { taskId: 'task', stepId: 'step', estimateSeconds: 1500, limitSeconds: 900 };

    expect(toTooLongRowLabel({ ...step, stepTitle, taskTitle })).toBe(label);
  });
});
