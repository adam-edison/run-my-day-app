import { describe, expect, it } from 'vitest';

import { isLockedTaskEdited } from '../../src/task/task-lock.helpers';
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

    expect(keepStepProgress({ status: 'ready', steps: savedSteps }, stepRequests, 'ready')).toEqual(
      [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Buy 10 stamps',
          estimateSeconds: 1200,
          status: 'done',
          timeSpentSeconds: 2100,
        },
        { title: 'Post the letter', estimateSeconds: 300, status: 'ready', timeSpentSeconds: null },
      ]
    );
  });
});

describe('a Done task moves back to another status', () => {
  it('keeps Done "Clean kitchen" progress when saved as Done, resets Dishes and Counters when it moves to Ready, and saves "Floor" as Ready only after that', () => {
    const cleanKitchen = {
      id: '3c4d5e6f-7a8b-4c9d-8e0f-1a2b3c4d5e6f',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Clean kitchen',
      status: 'done' as const,
      priority: 'none' as const,
      steps: [
        {
          id: '4d5e6f7a-8b9c-4d0e-9f1a-2b3c4d5e6f70',
          title: 'Dishes',
          estimateSeconds: 600,
          status: 'done' as const,
          timeSpentSeconds: 720,
        },
        {
          id: '5e6f7a8b-9c0d-4e1f-8a2b-3c4d5e6f7081',
          title: 'Counters',
          estimateSeconds: 300,
          status: 'done' as const,
          timeSpentSeconds: 300,
        },
      ],
      due: null,
      repeat: null,
    };
    const sameSteps = [
      { id: '4d5e6f7a-8b9c-4d0e-9f1a-2b3c4d5e6f70', title: 'Dishes', estimateSeconds: 600 },
      { id: '5e6f7a8b-9c0d-4e1f-8a2b-3c4d5e6f7081', title: 'Counters', estimateSeconds: 300 },
    ];
    const withFloor = {
      title: 'Clean kitchen',
      priority: 'none' as const,
      steps: [...sameSteps, { title: 'Floor', estimateSeconds: 600 }],
      due: null,
      repeat: null,
    };

    const keptDone = keepStepProgress(cleanKitchen, sameSteps, 'done');
    const movedBack = keepStepProgress(cleanKitchen, sameSteps, 'ready');
    const statusAfter = toStatusAfterSteps(movedBack, 'ready');
    const readySteps = cleanKitchen.steps.map(step => ({
      ...step,
      status: 'ready' as const,
      timeSpentSeconds: null,
    }));
    const readyKitchen = { ...cleanKitchen, status: 'ready' as const, steps: readySteps };
    const floorSaved = keepStepProgress(readyKitchen, withFloor.steps, 'ready');

    expect(keptDone.map(step => [step.title, step.status, step.timeSpentSeconds])).toEqual([
      ['Dishes', 'done', 720],
      ['Counters', 'done', 300],
    ]);
    expect(movedBack.map(step => [step.title, step.status, step.timeSpentSeconds])).toEqual([
      ['Dishes', 'ready', null],
      ['Counters', 'ready', null],
    ]);
    expect(statusAfter).toBe('ready');
    expect(isLockedTaskEdited(cleanKitchen, withFloor)).toBe(true);
    expect(isLockedTaskEdited(readyKitchen, withFloor)).toBe(false);
    expect(floorSaved[2]).toEqual({
      title: 'Floor',
      estimateSeconds: 600,
      status: 'ready',
      timeSpentSeconds: null,
    });
  });

  it('resets the done step of the Done "Pay rent" when it moves to Canceled', () => {
    const payRent = {
      status: 'done' as const,
      steps: [
        {
          id: '6a7b8c9d-0e1f-4a2b-8c3d-4e5f6a7b8c9d',
          title: 'Pay rent',
          estimateSeconds: 300,
          status: 'done' as const,
          timeSpentSeconds: 240,
        },
      ],
    };
    const stepRequests = [
      { id: '6a7b8c9d-0e1f-4a2b-8c3d-4e5f6a7b8c9d', title: 'Pay rent', estimateSeconds: 300 },
    ];

    const canceled = keepStepProgress(payRent, stepRequests, 'canceled');

    expect(canceled.map(step => [step.status, step.timeSpentSeconds])).toEqual([['ready', null]]);
    expect(toStatusAfterSteps(canceled, 'canceled')).toBe('canceled');
  });
});
