import { describe, expect, it, vi } from 'vitest';

import type { TaskEditorApiInterface } from '../../src/task-editor/task-editor-api.domain';
import { startReadyEditor } from '../_fixtures/task-editor/ready-task-editor';

const task = {
  id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
  createdAt: '2026-12-16T15:00:00.000Z',
  lastCompletedAt: null,
  completionCount: 0,
  title: 'Antibiotics',
  status: 'ready' as const,
  priority: 'none' as const,
  notes: '',
  groups: [],
  due: { date: '2026-12-17', time: null, isOptional: false },
  repeat: {
    type: 'dueDates' as const,
    ifMissed: 'oweAll' as const,
    rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
    ends: { type: 'afterCount' as const, count: 3, completedCount: 1 },
  },
  steps: [
    {
      id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      title: 'Take a pill',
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

describe('undoing a repeat removal in the task editor', () => {
  it('sends the undo even if the removal is still saving when Undo is pressed', async () => {
    const saveTask = vi.fn<TaskEditorApiInterface['saveTask']>();
    saveTask.mockResolvedValueOnce({
      type: 'saved',
      savedTask: { task: { ...task, due: null, repeat: null }, editEventId: null },
    });
    saveTask.mockResolvedValueOnce({ type: 'saved', savedTask: { task, editEventId: null } });
    const { actor } = await startReadyEditor({ task, saveTask });
    const { draft } = actor.getSnapshot().context;

    actor.send({
      type: 'dueChanged',
      draft: { ...draft, due: { date: '', time: '', isOptional: false } },
      timing: 'tapped',
    });
    actor.send({ type: 'undoRequested' });

    await vi.waitFor(() => expect(saveTask).toHaveBeenCalledTimes(2));
    expect(saveTask).toHaveBeenLastCalledWith(
      expect.objectContaining({ due: task.due, undoRepeatRemoval: true }),
      expect.any(AbortSignal)
    );
    expect(actor.getSnapshot().context.draft.repeat).toEqual(task.repeat);
  });
});
