import { describe, expect, it } from 'vitest';

import {
  hasOnlyOwnStepIds,
  keepStepProgress,
  markStepDone,
  toStatusAfterSteps,
  toTaskOutcome,
} from '../../src/task/task-progress.helpers';

describe('how a task ends', () => {
  it('marks "Buy stamps" done by hand with 35 min time spent and completes its task', () => {
    const steps = [
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Buy stamps',
        estimateSeconds: 1200,
        status: 'ready' as const,
        timeSpentSeconds: null,
      },
    ];

    const checkedOff = markStepDone(steps, '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', 2100);

    expect(checkedOff).toEqual([
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Buy stamps',
        estimateSeconds: 1200,
        status: 'done',
        timeSpentSeconds: 2100,
      },
    ]);
    expect(toStatusAfterSteps(checkedOff, 'ready')).toBe('done');
  });

  it('records a step marked done with an empty answer as done with no time spent', () => {
    const steps = [
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Buy stamps',
        estimateSeconds: 1200,
        status: 'ready' as const,
        timeSpentSeconds: null,
      },
    ];

    expect(markStepDone(steps, '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', null)).toEqual([
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Buy stamps',
        estimateSeconds: 1200,
        status: 'done',
        timeSpentSeconds: null,
      },
    ]);
  });

  it('completes "Clean kitchen" with Dishes and Counters done and Floor skipped', () => {
    const steps = [
      { status: 'done' as const },
      { status: 'done' as const },
      { status: 'skipped' as const },
    ];

    expect(toTaskOutcome(steps)).toBe('complete');
    expect(toStatusAfterSteps(steps, 'ready')).toBe('done');
  });

  it('counts "Clean kitchen" as skipped, not complete, when every step is skipped', () => {
    const steps = [
      { status: 'skipped' as const },
      { status: 'skipped' as const },
      { status: 'skipped' as const },
    ];

    expect(toTaskOutcome(steps)).toBe('skipped');
    expect(toStatusAfterSteps(steps, 'ready')).toBe('ready');
  });

  it('keeps a task open while one of its steps is not done or skipped', () => {
    const steps = [{ status: 'done' as const }, { status: 'interrupted' as const }];

    expect(toTaskOutcome(steps)).toBe('open');
    expect(toStatusAfterSteps(steps, 'started')).toBe('started');
  });
});

describe('step progress on save', () => {
  it('keeps the status and time spent of a saved step and gives a new step the Ready status', () => {
    const savedSteps = [
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Buy stamps',
        estimateSeconds: 1200,
        status: 'done' as const,
        timeSpentSeconds: 2100,
      },
    ];
    const stepRequests = [
      { id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Buy 10 stamps', estimateSeconds: 1200 },
      { title: 'Post the letter', estimateSeconds: 300 },
    ];

    expect(keepStepProgress(savedSteps, stepRequests)).toEqual([
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Buy 10 stamps',
        estimateSeconds: 1200,
        status: 'done',
        timeSpentSeconds: 2100,
      },
      { title: 'Post the letter', estimateSeconds: 300, status: 'ready', timeSpentSeconds: null },
    ]);
  });

  it('accepts saved step IDs used once each, with new steps that have no ID', () => {
    const savedSteps = [
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Dishes',
        estimateSeconds: 600,
        status: 'ready' as const,
        timeSpentSeconds: null,
      },
      {
        id: '2b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d6e',
        title: 'Counters',
        estimateSeconds: 300,
        status: 'ready' as const,
        timeSpentSeconds: null,
      },
    ];
    const stepRequests = [
      { id: '2b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d6e', title: 'Counters', estimateSeconds: 300 },
      { title: 'Floor', estimateSeconds: 600 },
      { title: 'Floor', estimateSeconds: 600 },
    ];

    expect(hasOnlyOwnStepIds(savedSteps, stepRequests)).toBe(true);
  });

  it('refuses a saved step ID used twice', () => {
    const savedSteps = [
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Dishes',
        estimateSeconds: 600,
        status: 'ready' as const,
        timeSpentSeconds: null,
      },
    ];
    const stepRequests = [
      { id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Dishes', estimateSeconds: 600 },
      { id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Dishes', estimateSeconds: 600 },
    ];

    expect(hasOnlyOwnStepIds(savedSteps, stepRequests)).toBe(false);
  });

  it('refuses a step ID that is not on the task', () => {
    const savedSteps = [
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Dishes',
        estimateSeconds: 600,
        status: 'ready' as const,
        timeSpentSeconds: null,
      },
    ];
    const stepRequests = [
      { id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Dishes', estimateSeconds: 600 },
      { id: '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d', title: 'Pay rent', estimateSeconds: 300 },
    ];

    expect(hasOnlyOwnStepIds(savedSteps, stepRequests)).toBe(false);
  });
});
