import { describe, expect, it } from 'vitest';

import { isLockedTaskEdited } from '../../src/task/task-lock.helpers';
import { keepStepProgress, toStatusAfterSteps } from '../../src/task/task-progress.helpers';

describe('a Done task moves back to another status', () => {
  it('keeps Done "Clean kitchen" progress when saved as Done, resets Dishes and Counters when it moves to Ready, and saves "Floor" as Ready only after that', () => {
    const cleanKitchen = {
      id: '3c4d5e6f-7a8b-4c9d-8e0f-1a2b3c4d5e6f',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      title: 'Clean kitchen',
      status: 'done' as const,
      priority: 'none' as const,
      notes: '',
      steps: [
        {
          id: '4d5e6f7a-8b9c-4d0e-9f1a-2b3c4d5e6f70',
          title: 'Dishes',
          estimateSeconds: 600,
          loopCount: 1,
          waitForDone: false,
          status: 'done' as const,
          timeSpentSeconds: 720,
        },
        {
          id: '5e6f7a8b-9c0d-4e1f-8a2b-3c4d5e6f7081',
          title: 'Counters',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          status: 'done' as const,
          timeSpentSeconds: 300,
        },
      ],
      due: null,
      repeat: null,
    };
    const sameSteps = [
      {
        id: '4d5e6f7a-8b9c-4d0e-9f1a-2b3c4d5e6f70',
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        waitForDone: false,
      },
      {
        id: '5e6f7a8b-9c0d-4e1f-8a2b-3c4d5e6f7081',
        title: 'Counters',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
      },
    ];
    const withFloor = {
      title: 'Clean kitchen',
      priority: 'none' as const,
      notes: '',
      steps: [
        ...sameSteps,
        { title: 'Floor', estimateSeconds: 600, loopCount: 1, waitForDone: false },
      ],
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
      loopCount: 1,
      waitForDone: false,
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
          loopCount: 1,
          waitForDone: false,
          status: 'done' as const,
          timeSpentSeconds: 240,
        },
      ],
    };
    const stepRequests = [
      {
        id: '6a7b8c9d-0e1f-4a2b-8c3d-4e5f6a7b8c9d',
        title: 'Pay rent',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
      },
    ];

    const canceled = keepStepProgress(payRent, stepRequests, 'canceled');

    expect(canceled.map(step => [step.status, step.timeSpentSeconds])).toEqual([['ready', null]]);
    expect(toStatusAfterSteps(canceled, 'canceled')).toBe('canceled');
  });

  it('keeps the steps of Done "Clean kitchen" when it is archived, and resets them when it is restored to Ready', () => {
    const steps = [
      {
        id: '4d5e6f7a-8b9c-4d0e-9f1a-2b3c4d5e6f70',
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        waitForDone: false,
        status: 'done' as const,
        timeSpentSeconds: 720,
      },
    ];
    const stepEdits = [
      {
        id: '4d5e6f7a-8b9c-4d0e-9f1a-2b3c4d5e6f70',
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        waitForDone: false,
      },
    ];
    const done = { status: 'done' as const, steps };
    const archived = { status: 'archived' as const, steps };

    const archivedSteps = keepStepProgress(done, stepEdits, 'archived');
    const undoneSteps = keepStepProgress(archived, stepEdits, 'done');
    const restoredSteps = keepStepProgress(archived, stepEdits, 'ready');

    expect(archivedSteps.map(step => [step.status, step.timeSpentSeconds])).toEqual([
      ['done', 720],
    ]);
    expect(toStatusAfterSteps(archivedSteps, 'archived')).toBe('archived');
    expect(undoneSteps.map(step => [step.status, step.timeSpentSeconds])).toEqual([['done', 720]]);
    expect(restoredSteps.map(step => [step.status, step.timeSpentSeconds])).toEqual([
      ['ready', null],
    ]);
    expect(toStatusAfterSteps(restoredSteps, 'ready')).toBe('ready');
  });

  it('keeps the progress of a Started task when it is archived and restored', () => {
    const steps = [
      {
        id: '4d5e6f7a-8b9c-4d0e-9f1a-2b3c4d5e6f70',
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        waitForDone: false,
        status: 'done' as const,
        timeSpentSeconds: 720,
      },
      {
        id: '5e6f7a8b-9c0d-4e1f-8a2b-3c4d5e6f7081',
        title: 'Counters',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
        status: 'ready' as const,
        timeSpentSeconds: null,
      },
    ];
    const stepEdits = steps.map(({ id, title, estimateSeconds, loopCount, waitForDone }) => ({
      id,
      title,
      estimateSeconds,
      loopCount,
      waitForDone,
    }));

    const restoredSteps = keepStepProgress({ status: 'archived', steps }, stepEdits, 'started');

    expect(restoredSteps.map(step => [step.status, step.timeSpentSeconds])).toEqual([
      ['done', 720],
      ['ready', null],
    ]);
  });
});
