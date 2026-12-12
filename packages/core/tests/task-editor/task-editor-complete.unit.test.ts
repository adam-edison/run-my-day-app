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
      title: 'Clean kitchen',
      status: 'ready' as const,
      due: null,
      steps: [
        {
          id: dishesId,
          title: 'Dishes',
          estimateSeconds: 600,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
        {
          id: floorId,
          title: 'Floor',
          estimateSeconds: 600,
          status: 'ready' as const,
          timeSpentSeconds: null,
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
          status: 'done' as const,
          timeSpentSeconds: 600,
        },
        {
          id: floorId,
          title: 'Floor',
          estimateSeconds: 600,
          status: 'done' as const,
          timeSpentSeconds: 600,
        },
      ],
    };
    const completeTask = vi
      .fn<TaskEditorApiInterface['completeTask']>()
      .mockResolvedValue({ type: 'completed', task: completedTask });
    const { actor } = await startReadyEditor({ task, completeTask });

    actor.send({ type: 'taskCompleteConfirmed' });
    await vi.advanceTimersByTimeAsync(0);

    expect(completeTask).toHaveBeenCalledExactlyOnceWith({ id: task.id }, expect.any(AbortSignal));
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
      title: 'Clean kitchen',
      status: 'ready' as const,
      due: null,
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Dishes',
          estimateSeconds: 600,
          status: 'ready' as const,
          timeSpentSeconds: null,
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

  it('shows the step not done and the task Ready again after the server reopens the step', async () => {
    const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Buy stamps',
      status: 'done' as const,
      due: null,
      steps: [
        {
          id: stepId,
          title: 'Buy stamps',
          estimateSeconds: 1200,
          status: 'done' as const,
          timeSpentSeconds: 2100,
        },
      ],
    };
    const reopenedTask = {
      ...task,
      status: 'ready' as const,
      steps: [
        {
          id: stepId,
          title: 'Buy stamps',
          estimateSeconds: 1200,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const reopenStep = vi
      .fn<TaskEditorApiInterface['reopenStep']>()
      .mockResolvedValue({ type: 'reopened', task: reopenedTask });
    const { actor } = await startReadyEditor({ task, reopenStep });

    actor.send({ type: 'stepReopenRequested', stepId });
    await vi.advanceTimersByTimeAsync(0);

    expect(reopenStep).toHaveBeenCalledExactlyOnceWith(
      { id: task.id, stepId },
      expect.any(AbortSignal)
    );
    expect(actor.getSnapshot().context.draft.status).toBe('ready');
    expect(actor.getSnapshot().context.draft.steps[0]?.status).toBe('ready');
  });

  it('undoes a completion back to the progress before it, and redoes it', async () => {
    const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Buy stamps',
      status: 'started' as const,
      due: null,
      steps: [
        {
          id: stepId,
          title: 'Buy stamps',
          estimateSeconds: 1200,
          status: 'ready' as const,
          timeSpentSeconds: null,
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
          status: 'done' as const,
          timeSpentSeconds: 1200,
        },
      ],
    };
    const completeTask = vi
      .fn<TaskEditorApiInterface['completeTask']>()
      .mockResolvedValue({ type: 'completed', task: completedTask });
    const restoreProgress = vi
      .fn<TaskEditorApiInterface['restoreProgress']>()
      .mockResolvedValueOnce({ type: 'restored', task })
      .mockResolvedValueOnce({ type: 'restored', task: completedTask });
    const { actor } = await startReadyEditor({ task, completeTask, restoreProgress });

    actor.send({ type: 'taskCompleteConfirmed' });
    await vi.advanceTimersByTimeAsync(0);
    actor.send({ type: 'undoRequested' });
    await vi.advanceTimersByTimeAsync(0);

    expect(actor.getSnapshot().context.draft.status).toBe('started');

    actor.send({ type: 'redoRequested' });
    await vi.advanceTimersByTimeAsync(0);

    expect(restoreProgress.mock.calls.map(([request]) => request)).toEqual([
      {
        id: task.id,
        status: 'started',
        steps: [{ id: stepId, status: 'ready', timeSpentSeconds: null }],
      },
      {
        id: task.id,
        status: 'done',
        steps: [{ id: stepId, status: 'done', timeSpentSeconds: 1200 }],
      },
    ]);
    expect(actor.getSnapshot().context.draft.status).toBe('done');
  });
});
