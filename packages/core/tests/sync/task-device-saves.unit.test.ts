import { describe, expect, it } from 'vitest';

import { applyTaskSave, toNewDeviceTask } from '../../src/sync/sync';

const taskId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
const savedStep = {
  id: stepId,
  title: 'Call',
  estimateSeconds: 300,
  loopCount: 1,
  waitForDone: false,
  groupId: null,
  status: 'ready' as const,
  timeSpentSeconds: null,
  finishedRounds: 0,
  finishedLoops: 0,
};

describe('task saves on the device', () => {
  it('makes a new task whose ID is the operation ID and whose first step has the chosen step ID', () => {
    const task = toNewDeviceTask({
      request: {
        title: 'Pay rent',
        status: 'ready',
        priority: 'none',
        categoryId: null,
        tagIds: [],
        due: null,
        repeat: null,
        operationId: taskId,
        stepId,
      },
      createdAt: '2026-12-16T10:00:00.000Z',
    });

    expect(task).toEqual({
      id: taskId,
      createdAt: '2026-12-16T10:00:00.000Z',
      title: 'Pay rent',
      status: 'ready',
      priority: 'none',
      categoryId: null,
      tagIds: [],
      notes: '',
      groups: [],
      lastCompletedAt: null,
      completionCount: 0,
      due: null,
      repeat: null,
      steps: [{ ...savedStep, title: 'Pay rent', waitForDone: true }],
    });
  });

  it('saves a new title, due date, and looping step group', () => {
    const before = {
      id: taskId,
      createdAt: '2026-12-16T10:00:00.000Z',
      title: 'Call the bank',
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      groups: [],
      lastCompletedAt: null,
      completionCount: 0,
      due: null,
      repeat: null,
      steps: [savedStep],
    };
    const group = {
      id: '8a9b0c1d-2e3f-4a5b-8c6d-7e8f9a0b1c2d',
      name: 'Follow up',
      loopCount: 2,
      position: 0,
    };
    const request = {
      id: taskId,
      title: 'Call the bank about the card',
      status: 'ready' as const,
      priority: 'none' as const,
      categoryId: null,
      tagIds: [],
      notes: '',
      groups: [group],
      due: { date: '2099-01-15', time: null, isOptional: true },
      repeat: null,
      editEventId: null,
      steps: [
        {
          id: stepId,
          title: 'Call',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          groupId: group.id,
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
      task: {
        ...before,
        categoryId: null,
        tagIds: [],
        title: 'Call the bank about the card',
        due: request.due,
        groups: [group],
        steps: before.steps.map(step => ({ ...step, groupId: group.id })),
      },
    });
  });

  it('refuses a blank title', () => {
    const before = {
      id: taskId,
      createdAt: '2026-12-16T10:00:00.000Z',
      title: 'Call the bank',
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      groups: [],
      lastCompletedAt: null,
      completionCount: 0,
      due: null,
      repeat: null,
      steps: [savedStep],
    };
    const request = {
      id: taskId,
      title: '',
      status: 'ready' as const,
      priority: 'none' as const,
      categoryId: null,
      tagIds: [],
      notes: '',
      groups: [],
      due: null,
      repeat: null,
      editEventId: null,
      steps: [
        {
          id: stepId,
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
      id: taskId,
      createdAt: '2026-12-16T10:00:00.000Z',
      title: 'Call the bank',
      status: 'canceled' as const,
      priority: 'none' as const,
      notes: '',
      groups: [],
      lastCompletedAt: null,
      completionCount: 0,
      due: null,
      repeat: null,
      steps: [savedStep],
    };
    const request = {
      id: taskId,
      title: 'Call the bank again',
      status: 'canceled' as const,
      priority: 'none' as const,
      categoryId: null,
      tagIds: [],
      notes: '',
      groups: [],
      due: null,
      repeat: null,
      editEventId: null,
      steps: [
        {
          id: stepId,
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
