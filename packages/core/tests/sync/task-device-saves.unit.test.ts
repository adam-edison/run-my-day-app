import { describe, expect, it } from 'vitest';

import { applyTaskSave, toNewDeviceTask } from '../../src/sync/sync';

describe('task saves on the device', () => {
  it('makes a new task whose ID is the operation ID and whose first step has the chosen step ID', () => {
    const task = toNewDeviceTask({
      request: {
        title: 'Pay rent',
        status: 'inbox',
        priority: 'none',
        due: null,
        repeat: null,
        operationId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
        stepId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      },
      createdAt: '2026-12-16T10:00:00.000Z',
    });

    expect(task).toEqual({
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-16T10:00:00.000Z',
      title: 'Pay rent',
      status: 'inbox',
      priority: 'none',
      notes: '',
      lastCompletedAt: null,
      due: null,
      repeat: null,
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Pay rent',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          status: 'ready',
          timeSpentSeconds: null,
        },
      ],
    });
  });

  it('saves a new title and due date', () => {
    const before = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-16T10:00:00.000Z',
      title: 'Call the bank',
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      lastCompletedAt: null,
      due: null,
      repeat: null,
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Call',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const request = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      title: 'Call the bank about the card',
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      due: { date: '2099-01-15', time: null, isOptional: true },
      repeat: null,
      editEventId: null,
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Call',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
        },
      ],
    };

    const change = applyTaskSave(before, request, {
      history: [],
      now: '2026-12-16T11:00:00.000Z',
      routines: [],
    });

    expect(change).toEqual({
      type: 'changed',
      task: { ...before, title: 'Call the bank about the card', due: request.due },
    });
  });

  it('refuses a blank title', () => {
    const before = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-16T10:00:00.000Z',
      title: 'Call the bank',
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      lastCompletedAt: null,
      due: null,
      repeat: null,
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Call',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const request = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      title: '',
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      due: null,
      repeat: null,
      editEventId: null,
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Call',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
        },
      ],
    };

    const change = applyTaskSave(before, request, {
      history: [],
      now: '2026-12-16T11:00:00.000Z',
      routines: [],
    });

    expect(change).toEqual({ type: 'rejected', rejection: 'invalidTitle' });
  });

  it('refuses a change to a task that is already Canceled', () => {
    const before = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-16T10:00:00.000Z',
      title: 'Call the bank',
      status: 'canceled' as const,
      priority: 'none' as const,
      notes: '',
      lastCompletedAt: null,
      due: null,
      repeat: null,
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Call',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const request = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      title: 'Call the bank again',
      status: 'canceled' as const,
      priority: 'none' as const,
      notes: '',
      due: null,
      repeat: null,
      editEventId: null,
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Call',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
        },
      ],
    };

    const change = applyTaskSave(before, request, {
      history: [],
      now: '2026-12-16T11:00:00.000Z',
      routines: [],
    });

    expect(change).toEqual({ type: 'rejected', rejection: 'taskLocked' });
  });
});
