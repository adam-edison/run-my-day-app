import { describe, expect, it } from 'vitest';

import {
  formatEstimate,
  toTaskEstimateSeconds,
  toTaskEstimateText,
  toStepCountText,
  toTaskSummaryText,
} from '../../src/task/task-estimate.helpers';

describe('task estimate', () => {
  it('is the sum of the estimates of the steps of Clean kitchen', () => {
    const steps = [
      { title: 'Dishes', estimateSeconds: 600 },
      { title: 'Counters', estimateSeconds: 300 },
      { title: 'Floor', estimateSeconds: 600 },
    ];

    expect(toTaskEstimateSeconds(steps)).toBe(1500);
  });

  it('is the estimate of the only step of a new task', () => {
    const steps = [{ title: 'Call the dentist', estimateSeconds: 300 }];

    expect(toTaskEstimateSeconds(steps)).toBe(300);
  });
});

describe('estimate text', () => {
  it('shows the estimate of Clean kitchen in minutes', () => {
    const steps = [
      { title: 'Dishes', estimateSeconds: 600 },
      { title: 'Counters', estimateSeconds: 300 },
      { title: 'Floor', estimateSeconds: 600 },
    ];

    expect(toTaskEstimateText(steps)).toBe('25 min');
  });

  it('shows whole minutes in minutes', () => {
    expect(formatEstimate(1080)).toBe('18 min');
  });

  it('shows hours and minutes for an estimate over an hour', () => {
    expect(formatEstimate(6900)).toBe('1 h 55 min');
  });

  it('shows seconds for a 30-second step', () => {
    expect(formatEstimate(30)).toBe('30 s');
  });

  it('shows minutes and seconds for an estimate with both', () => {
    expect(formatEstimate(90)).toBe('1 min 30 s');
  });
});

describe('task summary text', () => {
  it('shows the step count and the estimate of Clean kitchen', () => {
    const steps = [
      { title: 'Dishes', estimateSeconds: 600 },
      { title: 'Counters', estimateSeconds: 300 },
      { title: 'Floor', estimateSeconds: 600 },
    ];

    expect(toTaskSummaryText(steps)).toBe('3 steps · 25 min');
  });

  it('shows one step for a new task', () => {
    const steps = [{ title: 'Call the dentist', estimateSeconds: 300 }];

    expect(toTaskSummaryText(steps)).toBe('1 step · 5 min');
  });

  it('counts the steps of Clean kitchen for the task list row', () => {
    const steps = [{ title: 'Dishes' }, { title: 'Counters' }, { title: 'Floor' }];

    expect(toStepCountText(steps)).toBe('3 steps');
  });
});
