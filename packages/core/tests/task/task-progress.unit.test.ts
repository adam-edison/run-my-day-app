import { describe, expect, it } from 'vitest';

import {
  keepLoopCounts,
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
        loopCount: 1,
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
        loopCount: 1,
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
        loopCount: 1,
        status: 'ready' as const,
        timeSpentSeconds: null,
      },
    ];

    expect(markStepDone(steps, '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', null)).toEqual([
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Buy stamps',
        estimateSeconds: 1200,
        loopCount: 1,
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
        loopCount: 1,
        status: 'done' as const,
        timeSpentSeconds: 2100,
      },
    ];
    const stepRequests = [
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Buy 10 stamps',
        estimateSeconds: 1200,
        loopCount: 1,
      },
      { title: 'Post the letter', estimateSeconds: 300, loopCount: 1 },
    ];

    expect(keepStepProgress(savedSteps, stepRequests)).toEqual([
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Buy 10 stamps',
        estimateSeconds: 1200,
        loopCount: 1,
        status: 'done',
        timeSpentSeconds: 2100,
      },
      {
        title: 'Post the letter',
        estimateSeconds: 300,
        loopCount: 1,
        status: 'ready',
        timeSpentSeconds: null,
      },
    ]);
  });
});

describe('loop counts on save', () => {
  it('keeps the saved loop count of a step saved without one, and gives a new step 1 loop', () => {
    const plankId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const savedSteps = [
      {
        id: plankId,
        title: 'Plank',
        estimateSeconds: 60,
        loopCount: 3,
        status: 'ready' as const,
        timeSpentSeconds: null,
      },
    ];
    const stepRequests = [
      { id: plankId, title: 'Side plank', estimateSeconds: 60 },
      { title: 'Rest', estimateSeconds: 30 },
      { title: '10 push-ups', estimateSeconds: 120, loopCount: 2 },
    ];

    expect(keepLoopCounts(savedSteps, stepRequests)).toEqual([
      { id: plankId, title: 'Side plank', estimateSeconds: 60, loopCount: 3 },
      { title: 'Rest', estimateSeconds: 30, loopCount: 1 },
      { title: '10 push-ups', estimateSeconds: 120, loopCount: 2 },
    ]);
  });
});
