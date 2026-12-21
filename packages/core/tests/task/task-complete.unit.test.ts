import { describe, expect, it } from 'vitest';

import { completeAllSteps, toStatusAfterSteps } from '../../src/task/task-progress.helpers';

describe('completing a task by hand', () => {
  it('completes "Clean kitchen" with each open step at its estimate, and Dishes keeps 12 min', () => {
    const steps = [
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'done' as const,
        timeSpentSeconds: 720,
        finishedRounds: 0,
        finishedLoops: 0,
      },
      {
        id: '8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60',
        title: 'Counters',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready' as const,
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
      {
        id: '9b3e4f5a-6d7c-4e8f-a0b1-2c3d4e5f6071',
        title: 'Floor',
        estimateSeconds: 600,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready' as const,
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
    ];

    const completed = completeAllSteps(steps, []);

    expect(completed.map(step => [step.title, step.status, step.timeSpentSeconds])).toEqual([
      ['Dishes', 'done', 720],
      ['Counters', 'done', 300],
      ['Floor', 'done', 600],
    ]);
    expect(toStatusAfterSteps(completed, 'ready')).toBe('done');
  });

  it('keeps a skipped step skipped and still completes the task', () => {
    const steps = [
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'skipped' as const,
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
      {
        id: '8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60',
        title: 'Counters',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready' as const,
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
    ];

    const completed = completeAllSteps(steps, []);

    expect(completed.map(step => [step.title, step.status, step.timeSpentSeconds])).toEqual([
      ['Dishes', 'skipped', null],
      ['Counters', 'done', 300],
    ]);
    expect(toStatusAfterSteps(completed, 'started')).toBe('done');
  });
});
