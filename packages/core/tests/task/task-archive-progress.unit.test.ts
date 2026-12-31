import { describe, expect, it } from 'vitest';

import { keepStepProgress } from '../../src/task/task-progress.helpers';

describe('a Started task is archived', () => {
  it('keeps the progress of a Started task when it is archived and restored', () => {
    const steps = [
      {
        id: '4d5e6f7a-8b9c-4d0e-9f1a-2b3c4d5e6f70',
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
        id: '5e6f7a8b-9c0d-4e1f-8a2b-3c4d5e6f7081',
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
    const stepEdits = steps.map(({ id, title, estimateSeconds, loopCount, waitForDone }) => ({
      id,
      title,
      estimateSeconds,
      loopCount,
      waitForDone,
    }));

    const restoredSteps = keepStepProgress({ status: 'archived', steps }, stepEdits, {
      status: 'started',
    });

    expect(restoredSteps.map(step => [step.status, step.timeSpentSeconds])).toEqual([
      ['done', 720],
      ['ready', null],
    ]);
  });
});
