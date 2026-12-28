import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { startReadyEditor } from '../_fixtures/task-editor/ready-task-editor';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('priority in the task editor machine', () => {
  it('saves a priority change at once, then undoes and redoes it', async () => {
    const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      title: 'Call the bank',
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      groups: [],
      due: null,
      repeat: null,
      steps: [
        {
          id: stepId,
          title: 'Call the bank',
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
    const { actor, taskApi } = await startReadyEditor({ task });

    actor.send({
      type: 'priorityChanged',
      draft: {
        title: 'Call the bank',
        status: 'ready' as const,
        priority: 'urgent' as const,
        categoryId: null,
        tagIds: [],
        notes: '',
        groups: [],
        steps: [
          {
            key: stepId,
            title: 'Call the bank',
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
        due: { date: '', time: '', isOptional: false },
        repeat: null,
      },
    });
    await vi.advanceTimersByTimeAsync(0);

    expect(taskApi.saveTask).toHaveBeenCalledOnce();
    expect(vi.mocked(taskApi.saveTask).mock.calls[0]?.[0].priority).toBe('urgent');

    actor.send({ type: 'undoRequested' });
    await vi.advanceTimersByTimeAsync(0);

    expect(actor.getSnapshot().context.draft.priority).toBe('none');
    expect(vi.mocked(taskApi.saveTask).mock.calls[1]?.[0].priority).toBe('none');

    actor.send({ type: 'redoRequested' });
    await vi.advanceTimersByTimeAsync(0);

    expect(actor.getSnapshot().context.draft.priority).toBe('urgent');
    expect(vi.mocked(taskApi.saveTask).mock.calls[2]?.[0].priority).toBe('urgent');
  });
});
