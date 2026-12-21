import { describe, expect, it } from 'vitest';

import {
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
        waitForDone: false,
        groupId: null,
        status: 'ready' as const,
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
    ];

    const checkedOff = markStepDone(steps, [], {
      stepId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      timeSpentSeconds: 2100,
    });

    expect(checkedOff).toEqual([
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Buy stamps',
        estimateSeconds: 1200,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'done',
        timeSpentSeconds: 2100,
        finishedRounds: 1,
        finishedLoops: 0,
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
        waitForDone: false,
        groupId: null,
        status: 'ready' as const,
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
    ];

    expect(
      markStepDone(steps, [], {
        stepId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        timeSpentSeconds: null,
      })
    ).toEqual([
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Buy stamps',
        estimateSeconds: 1200,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'done',
        timeSpentSeconds: null,
        finishedRounds: 1,
        finishedLoops: 0,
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
        waitForDone: false,
        groupId: null,
        status: 'done' as const,
        timeSpentSeconds: 2100,
        finishedRounds: 0,
        finishedLoops: 0,
      },
    ];
    const stepRequests = [
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Buy 10 stamps',
        estimateSeconds: 1200,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
      },
      {
        title: 'Post the letter',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
      },
    ];

    expect(keepStepProgress({ status: 'ready', steps: savedSteps }, stepRequests, 'ready')).toEqual(
      [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Buy 10 stamps',
          estimateSeconds: 1200,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'done',
          timeSpentSeconds: 2100,
          finishedRounds: 0,
          finishedLoops: 0,
        },
        {
          title: 'Post the letter',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'ready',
          timeSpentSeconds: null,
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ]
    );
  });
});
