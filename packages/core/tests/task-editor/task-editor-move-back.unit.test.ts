import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { TaskEditorApiInterface } from '../../src/task-editor/task-editor';
import { startReadyEditor } from '../_fixtures/task-editor/ready-task-editor';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('moving a Done task back in the task editor machine', () => {
  it('saves Ready for the Done "Shower", shows its step Ready, and leaves no Undo that would show Done again', async () => {
    const stepId = '9b3e7a8c-5d0f-4ec1-8b62-7d8e9fa0b1c2';
    const doneTask = {
      id: '6f7a8b9c-0d1e-4f2a-9b3c-4d5e6f7a8b9c',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      title: 'Shower',
      status: 'done' as const,
      priority: 'none' as const,
      notes: '',
      groups: [],
      due: null,
      repeat: null,
      steps: [
        {
          id: stepId,
          title: 'Shower',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'done' as const,
          timeSpentSeconds: 290,
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
    };
    const readyTask = {
      ...doneTask,
      status: 'ready' as const,
      steps: [
        {
          id: stepId,
          title: 'Shower',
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
      .fn<TaskEditorApiInterface['saveTask']>()
      .mockResolvedValue({ type: 'saved', savedTask: { task: readyTask, editEventId: null } });
    const { actor } = await startReadyEditor({ task: doneTask, saveTask });
    const { draft } = actor.getSnapshot().context;

    actor.send({ type: 'statusChanged', draft: { ...draft, status: 'ready' } });
    await vi.advanceTimersByTimeAsync(1000);
    actor.send({ type: 'undoRequested' });
    await vi.advanceTimersByTimeAsync(1000);
    const { context } = actor.getSnapshot();

    expect(saveTask).toHaveBeenCalledTimes(1);
    expect(saveTask.mock.calls[0]?.[0].status).toBe('ready');
    expect(context.draft.status).toBe('ready');
    expect(context.draft.steps.map(step => step.status)).toEqual(['ready']);
    expect(context.undoEntries).toEqual([]);
  });
});
