import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { TaskEditorApiInterface } from '../../src/task-editor/task-editor';
import { startReadyEditor } from '../_fixtures/task-editor/ready-task-editor';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('completing a task in the task editor machine', () => {
  it('shows the task Done and every step done after the server completes it', async () => {
    const dishesId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const floorId = '8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60';
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      title: 'Clean kitchen',
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      groups: [],
      due: null,
      repeat: null,
      steps: [
        {
          id: dishesId,
          title: 'Dishes',
          estimateSeconds: 600,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'ready' as const,
          timeSpentSeconds: null,
          finishedRounds: 0,
          finishedLoops: 0,
        },
        {
          id: floorId,
          title: 'Floor',
          estimateSeconds: 600,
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
          id: dishesId,
          title: 'Dishes',
          estimateSeconds: 600,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'done' as const,
          timeSpentSeconds: 600,
          finishedRounds: 0,
          finishedLoops: 0,
        },
        {
          id: floorId,
          title: 'Floor',
          estimateSeconds: 600,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'done' as const,
          timeSpentSeconds: 600,
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
    };
    const completeTask = vi
      .fn<TaskEditorApiInterface['completeTask']>()
      .mockResolvedValue({ type: 'completed', task: completedTask });
    const { actor } = await startReadyEditor({ task, completeTask });

    actor.send({ type: 'taskCompleteConfirmed' });
    await vi.advanceTimersByTimeAsync(0);

    expect(completeTask).toHaveBeenCalledExactlyOnceWith(
      { id: task.id, changeId: 'c0a80121-7ac0-4b1c-8d2e-3f4a5b6c7d8e' },
      expect.any(AbortSignal)
    );
    expect(actor.getSnapshot().context.draft.status).toBe('done');
    expect(actor.getSnapshot().context.draft.steps.map(step => step.status)).toEqual([
      'done',
      'done',
    ]);
  });

  it('shows a message when the server does not confirm the completion', async () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      title: 'Clean kitchen',
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      groups: [],
      due: null,
      repeat: null,
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Dishes',
          estimateSeconds: 600,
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
    const completeTask = vi
      .fn<TaskEditorApiInterface['completeTask']>()
      .mockRejectedValue(new Error('Request failed'));
    const { actor } = await startReadyEditor({ task, completeTask });

    actor.send({ type: 'taskCompleteConfirmed' });
    await vi.advanceTimersByTimeAsync(0);

    expect(actor.getSnapshot().context.unconfirmedChange).toBe('complete');
    expect(actor.getSnapshot().context.draft.status).toBe('ready');
  });
});
