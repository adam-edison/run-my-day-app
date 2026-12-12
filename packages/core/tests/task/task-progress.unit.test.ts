import { describe, expect, it } from 'vitest';

import {
  markStepDone,
  toStatusAfterSteps,
  toStepsUpdate,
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
        groupId: null,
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
        groupId: null,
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
        groupId: null,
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
        groupId: null,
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
        groupId: null,
      },
    ];
    const stepRequests = [
      { id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Buy 10 stamps', estimateSeconds: 1200 },
      { title: 'Post the letter', estimateSeconds: 300 },
    ];

    const update = toStepsUpdate(
      { steps: savedSteps, groups: [] },
      { steps: stepRequests },
      () => ''
    );

    expect(update).toEqual({
      type: 'resolved',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Buy 10 stamps',
          estimateSeconds: 1200,
          loopCount: 1,
          status: 'done',
          timeSpentSeconds: 2100,
          groupId: null,
        },
        {
          title: 'Post the letter',
          estimateSeconds: 300,
          loopCount: 1,
          status: 'ready',
          timeSpentSeconds: null,
          groupId: null,
        },
      ],
    });
  });

  it('saves a requested loop count and keeps the saved loop count when a request has none', () => {
    const savedSteps = [
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: '10 push-ups',
        estimateSeconds: 120,
        loopCount: 3,
        status: 'ready' as const,
        timeSpentSeconds: null,
        groupId: null,
      },
      {
        id: '0b9e8d7c-6a5b-4c3d-9e2f-1a0b9c8d7e6f',
        title: 'Plank',
        estimateSeconds: 60,
        loopCount: 1,
        status: 'ready' as const,
        timeSpentSeconds: null,
        groupId: null,
      },
    ];
    const stepRequests = [
      { id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: '10 push-ups', estimateSeconds: 120 },
      {
        id: '0b9e8d7c-6a5b-4c3d-9e2f-1a0b9c8d7e6f',
        title: 'Plank',
        estimateSeconds: 60,
        loopCount: 3,
      },
    ];

    const update = toStepsUpdate(
      { steps: savedSteps, groups: [] },
      { steps: stepRequests },
      () => ''
    );

    expect(update.type === 'resolved' && update.steps.map(step => step.loopCount)).toEqual([3, 3]);
  });
});
