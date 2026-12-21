import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { TaskEditorApiInterface } from '../../src/task-editor/task-editor';
import { startReadyEditor } from '../_fixtures/task-editor/ready-task-editor';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('undoing a completion in the task editor machine', () => {
  it('undoes a completion back to the progress before it, and redoes it', async () => {
    const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      title: 'Buy stamps',
      status: 'started' as const,
      priority: 'none' as const,
      notes: '',
      groups: [],
      due: null,
      repeat: null,
      steps: [
        {
          id: stepId,
          title: 'Buy stamps',
          estimateSeconds: 1200,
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
    const completedTask = {
      ...task,
      status: 'done' as const,
      steps: [
        {
          id: stepId,
          title: 'Buy stamps',
          estimateSeconds: 1200,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'done' as const,
          timeSpentSeconds: 1200,
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
    };
    const completeTask = vi
      .fn<TaskEditorApiInterface['completeTask']>()
      .mockResolvedValue({ type: 'completed', task: completedTask });
    const restoreProgress = vi
      .fn<TaskEditorApiInterface['restoreProgress']>()
      .mockResolvedValue({ type: 'restored', task });
    const { actor } = await startReadyEditor({ task, completeTask, restoreProgress });

    actor.send({ type: 'taskCompleteConfirmed' });
    await vi.advanceTimersByTimeAsync(0);
    actor.send({ type: 'undoRequested' });
    await vi.advanceTimersByTimeAsync(0);

    expect(actor.getSnapshot().context.draft.status).toBe('started');

    actor.send({ type: 'redoRequested' });
    await vi.advanceTimersByTimeAsync(0);

    expect(restoreProgress).toHaveBeenCalledExactlyOnceWith(
      {
        id: task.id,
        status: 'started',
        steps: [
          {
            id: stepId,
            status: 'ready',
            timeSpentSeconds: null,
            finishedRounds: 0,
            finishedLoops: 0,
          },
        ],
        due: null,
        repeat: null,
        lastCompletedAt: null,
        completionCount: 0,
      },
      expect.any(AbortSignal)
    );
    expect(completeTask).toHaveBeenCalledTimes(2);
    expect(actor.getSnapshot().context.draft.status).toBe('done');
  });
});
