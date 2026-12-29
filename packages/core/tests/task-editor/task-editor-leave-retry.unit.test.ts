import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toTaskEditorStatus } from '../../src/task-editor/task-editor';
import { startReadyEditor } from '../_fixtures/task-editor/ready-task-editor';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('leaving after an unconfirmed save in the task editor machine', () => {
  it('retries an unconfirmed save while the editor stays open and leaves after saving', async () => {
    const payStepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      title: 'Pay rent',
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      groups: [],
      due: null,
      repeat: null,
      steps: [
        {
          id: payStepId,
          title: 'Pay',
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
    const saveTask = vi
      .fn()
      .mockRejectedValueOnce(new Error('Offline'))
      .mockResolvedValue({ type: 'saved', savedTask: { task, editEventId: null } });
    const { actor } = await startReadyEditor({ task, saveTask });
    const steps = [
      {
        key: payStepId,
        title: 'Pay',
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

    actor.send({
      type: 'titleChanged',
      draft: {
        title: 'Pay December rent',
        status: 'ready' as const,
        priority: 'none' as const,
        categoryId: null,
        tagIds: [],
        notes: '',
        groups: [],
        steps,
        due: { date: '', time: '', isOptional: false },
        repeat: null,
      },
    });
    await vi.advanceTimersByTimeAsync(1000);

    expect(toTaskEditorStatus(actor.getSnapshot()).saveStatus).toBe('retrying');

    await vi.advanceTimersByTimeAsync(1000);

    expect(toTaskEditorStatus(actor.getSnapshot()).saveStatus).toBe('saved');
    expect(saveTask).toHaveBeenCalledTimes(2);
    actor.send({ type: 'leaveRequested' });
    expect(actor.getSnapshot().status).toBe('done');
  });
});
