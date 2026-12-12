import { describe, expect, it } from 'vitest';

import {
  formatEstimate,
  toTaskEstimateSeconds,
  toTaskEstimateText,
} from '../../src/task/task-estimate.helpers';

describe('task estimate', () => {
  it('is the sum of the estimates of the steps of Clean kitchen', () => {
    const steps = [
      { title: 'Dishes', estimateSeconds: 600, loopCount: 1, groupId: null },
      { title: 'Counters', estimateSeconds: 300, loopCount: 1, groupId: null },
      { title: 'Floor', estimateSeconds: 600, loopCount: 1, groupId: null },
    ];

    expect(toTaskEstimateSeconds({ steps, groups: [] })).toBe(1500);
  });

  it('is the estimate of the only step of a new task', () => {
    const steps = [
      { title: 'Call the dentist', estimateSeconds: 300, loopCount: 1, groupId: null },
    ];

    expect(toTaskEstimateSeconds({ steps, groups: [] })).toBe(300);
  });

  it('counts the step 10 push-ups of 2 min with 3 loops as 6 min', () => {
    const steps = [{ title: '10 push-ups', estimateSeconds: 120, loopCount: 3, groupId: null }];

    expect(toTaskEstimateSeconds({ steps, groups: [] })).toBe(360);
  });

  it('adds a looped step as its estimate times its loop count', () => {
    const steps = [
      { title: 'Warm up', estimateSeconds: 300, loopCount: 1, groupId: null },
      { title: '10 push-ups', estimateSeconds: 120, loopCount: 3, groupId: null },
    ];

    expect(toTaskEstimateText({ steps, groups: [] })).toBe('11 min');
  });
});

describe('estimate text', () => {
  it('shows the estimate of Clean kitchen in minutes', () => {
    const steps = [
      { title: 'Dishes', estimateSeconds: 600, loopCount: 1, groupId: null },
      { title: 'Counters', estimateSeconds: 300, loopCount: 1, groupId: null },
      { title: 'Floor', estimateSeconds: 600, loopCount: 1, groupId: null },
    ];

    expect(toTaskEstimateText({ steps, groups: [] })).toBe('25 min');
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
