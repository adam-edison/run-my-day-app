import { describe, expect, it } from 'vitest';

import {
  keepStepProgress,
  markStepDone,
  skipTask,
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
    expect(toTaskOutcome(checkedOff)).toBe('complete');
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

  it('completes "Clean kitchen" when the task is skipped after 2 steps are done', () => {
    const steps = [
      {
        id: '1b0f6a52-3c1e-4d7a-9f4b-2e8c5d6a7b01',
        title: 'Dishes',
        estimateSeconds: 600,
        status: 'done' as const,
        timeSpentSeconds: 600,
      },
      {
        id: '1b0f6a52-3c1e-4d7a-9f4b-2e8c5d6a7b02',
        title: 'Counters',
        estimateSeconds: 300,
        status: 'done' as const,
        timeSpentSeconds: 300,
      },
      {
        id: '1b0f6a52-3c1e-4d7a-9f4b-2e8c5d6a7b03',
        title: 'Floor',
        estimateSeconds: 600,
        status: 'ready' as const,
        timeSpentSeconds: null,
      },
    ];

    const skipped = skipTask(steps);

    expect(skipped.map(step => [step.title, step.status])).toEqual([
      ['Dishes', 'done'],
      ['Counters', 'done'],
      ['Floor', 'skipped'],
    ]);
    expect(toTaskOutcome(skipped)).toBe('complete');
  });

  it('counts "Clean kitchen" as skipped, not complete, when every step is skipped', () => {
    const steps = [
      {
        id: '1b0f6a52-3c1e-4d7a-9f4b-2e8c5d6a7b01',
        title: 'Dishes',
        estimateSeconds: 600,
        status: 'ready' as const,
        timeSpentSeconds: null,
      },
      {
        id: '1b0f6a52-3c1e-4d7a-9f4b-2e8c5d6a7b02',
        title: 'Counters',
        estimateSeconds: 300,
        status: 'ready' as const,
        timeSpentSeconds: null,
      },
      {
        id: '1b0f6a52-3c1e-4d7a-9f4b-2e8c5d6a7b03',
        title: 'Floor',
        estimateSeconds: 600,
        status: 'ready' as const,
        timeSpentSeconds: null,
      },
    ];

    const skipped = skipTask(steps);

    expect(skipped.map(step => step.status)).toEqual(['skipped', 'skipped', 'skipped']);
    expect(toTaskOutcome(skipped)).toBe('skipped');
  });

  it('keeps a task open while one of its steps is not done or skipped', () => {
    const steps = [{ status: 'done' as const }, { status: 'interrupted' as const }];

    expect(toTaskOutcome(steps)).toBe('open');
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
});
