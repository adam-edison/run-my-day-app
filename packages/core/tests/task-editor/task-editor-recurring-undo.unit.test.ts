import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toRepeatText } from '../../src/task/repeat-text.helpers';
import type { TaskEditorApiInterface } from '../../src/task-editor/task-editor';
import { startReadyEditor } from '../_fixtures/task-editor/ready-task-editor';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('undoing the completion of a recurring task in the task editor machine', () => {
  it('shows the next due date after the completion, and brings back the earlier due date and last completed time on undo', async () => {
    const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: '2026-12-11T15:00:00.000Z',
      completionCount: 0,
      repeat: {
        type: 'dueDates' as const,
        ifMissed: 'oweAll' as const,
        rule: { frequency: 'weekly' as const, interval: 1, days: ['friday' as const] },
        ends: { type: 'never' as const },
      },
      title: 'Water plants',
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      groups: [],
      due: { date: '2026-12-18', time: null, isOptional: false },
      steps: [
        {
          id: stepId,
          title: 'Fill the can',
          estimateSeconds: 120,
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
    const restartedTask = {
      ...task,
      due: { date: '2026-12-25', time: null, isOptional: false },
      lastCompletedAt: '2026-12-18T15:00:00.000Z',
      completionCount: 0,
    };
    const completeTask = vi
      .fn<TaskEditorApiInterface['completeTask']>()
      .mockResolvedValue({ type: 'completed', task: restartedTask });
    const undoCompletion = vi
      .fn<TaskEditorApiInterface['undoCompletion']>()
      .mockResolvedValue({ type: 'restored', task });
    const { actor } = await startReadyEditor({ task, completeTask, undoCompletion });

    actor.send({ type: 'taskCompleteConfirmed' });
    await vi.advanceTimersByTimeAsync(0);

    expect(actor.getSnapshot().context.draft.due).toEqual({
      date: '2026-12-25',
      time: '',
      isOptional: false,
    });

    actor.send({ type: 'undoRequested' });
    await vi.advanceTimersByTimeAsync(0);

    expect(undoCompletion).toHaveBeenCalledExactlyOnceWith(
      {
        id: task.id,
        completionId: 'c0a80121-7ac0-4b1c-8d2e-3f4a5b6c7d8e',
        completion: {
          before: expect.objectContaining({
            due: { date: '2026-12-18', time: null, isOptional: false },
            lastCompletedAt: '2026-12-11T15:00:00.000Z',
          }),
          after: expect.objectContaining({
            due: { date: '2026-12-25', time: null, isOptional: false },
            lastCompletedAt: '2026-12-18T15:00:00.000Z',
          }),
        },
      },
      expect.any(AbortSignal)
    );
    expect(actor.getSnapshot().context.draft.due).toEqual({
      date: '2026-12-18',
      time: '',
      isOptional: false,
    });
  });

  it('sends 0 done when the completion of "Vitamins", daily ending after 3 times, is undone, and shows 1 done after completing again', async () => {
    const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const rule = { frequency: 'daily' as const, interval: 1, skipWeekends: false };
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      repeat: {
        type: 'dueDates' as const,
        ifMissed: 'oweAll' as const,
        rule,
        ends: { type: 'afterCount' as const, count: 3, completedCount: 0 },
      },
      title: 'Vitamins',
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      groups: [],
      due: { date: '2026-12-16', time: null, isOptional: false },
      steps: [
        {
          id: stepId,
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
    const restartedTask = {
      ...task,
      due: { date: '2026-12-17', time: null, isOptional: false },
      repeat: {
        ...task.repeat,
        ends: { type: 'afterCount' as const, count: 3, completedCount: 1 },
      },
    };
    const completeTask = vi
      .fn<TaskEditorApiInterface['completeTask']>()
      .mockResolvedValue({ type: 'completed', task: restartedTask });
    const undoCompletion = vi
      .fn<TaskEditorApiInterface['undoCompletion']>()
      .mockResolvedValue({ type: 'restored', task });
    const { actor } = await startReadyEditor({ task, completeTask, undoCompletion });

    actor.send({ type: 'taskCompleteConfirmed' });
    await vi.advanceTimersByTimeAsync(0);
    actor.send({ type: 'undoRequested' });
    await vi.advanceTimersByTimeAsync(0);
    const repeatAfterUndo = actor.getSnapshot().context.draft.repeat;
    actor.send({ type: 'taskCompleteConfirmed' });
    await vi.advanceTimersByTimeAsync(0);
    const repeatAfterSecondCompletion = actor.getSnapshot().context.draft.repeat;

    expect(undoCompletion).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        completion: {
          before: expect.objectContaining({
            repeat: {
              type: 'dueDates',
              ifMissed: 'oweAll',
              rule: { frequency: 'daily', interval: 1, skipWeekends: false },
              ends: { type: 'afterCount', count: 3, completedCount: 0 },
            },
          }),
          after: expect.objectContaining({ due: restartedTask.due }),
        },
      }),
      expect.any(AbortSignal)
    );
    expect(completeTask).toHaveBeenCalledTimes(2);
    expect(
      [repeatAfterUndo, repeatAfterSecondCompletion].map(repeat => repeat && toRepeatText(repeat))
    ).toEqual(['daily, 3 times · 0 done, 3 left', 'daily, 3 times · 1 done, 2 left']);
  });
});
