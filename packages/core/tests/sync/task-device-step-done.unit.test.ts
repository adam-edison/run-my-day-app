import { describe, expect, it } from 'vitest';

import { applyStepDone } from '../../src/sync/sync';

describe('steps marked done on the device', () => {
  it('marks the last step done and makes the task Done', () => {
    const before = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-16T10:00:00.000Z',
      title: 'Call the bank',
      status: 'started' as const,
      priority: 'none' as const,
      notes: '',
      groups: [],
      lastCompletedAt: null,
      completionCount: 0,
      due: null,
      repeat: null,
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Call',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'ready' as const,
          timeSpentSeconds: null,
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
    };
    const request = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      stepId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      timeSpentSeconds: 240,
    };

    const change = applyStepDone(before, request, {
      history: [],
      now: '2026-12-16T11:00:00.000Z',
      routines: [],
    });

    expect(change).toMatchObject({
      type: 'changed',
      task: { status: 'done', steps: [{ status: 'done', timeSpentSeconds: 240 }] },
    });
  });

  it('refuses to mark a step done twice', () => {
    const before = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-16T10:00:00.000Z',
      title: 'Call the bank',
      status: 'started' as const,
      priority: 'none' as const,
      notes: '',
      groups: [],
      lastCompletedAt: null,
      completionCount: 0,
      due: null,
      repeat: null,
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Call',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'done' as const,
          timeSpentSeconds: 240,
          finishedRounds: 0,
          finishedLoops: 0,
        },
        {
          id: '8a9b0c1d-2e3f-4a5b-8c6d-7e8f9a0b1c2d',
          title: 'Write it down',
          estimateSeconds: 60,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'ready' as const,
          timeSpentSeconds: null,
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
    };
    const request = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      stepId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      timeSpentSeconds: 240,
    };

    const change = applyStepDone(before, request, {
      history: [],
      now: '2026-12-16T11:00:00.000Z',
      routines: [],
    });

    expect(change).toEqual({ type: 'rejected', rejection: 'alreadyDone' });
  });
});
