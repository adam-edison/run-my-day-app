import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { TaskEditorApiInterface } from '../../src/task-editor/task-editor';
import { startReadyEditor } from '../_fixtures/task-editor/ready-task-editor';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('skipping the occurrence in the task editor machine', () => {
  it('asks the server to skip, shows Dec 17 with 2 times left, and brings back Dec 16 with 3 times left on undo', async () => {
    const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const repeat = {
      type: 'dueDates' as const,
      rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
      ends: { type: 'afterCount' as const, count: 3 },
    };
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Take antibiotics',
      status: 'ready' as const,
      due: { date: '2026-12-16', time: null },
      repeat,
      steps: [
        {
          id: stepId,
          title: 'Take antibiotics',
          estimateSeconds: 60,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const skippedTask = {
      ...task,
      due: { date: '2026-12-17', time: null },
      repeat: { ...repeat, ends: { type: 'afterCount' as const, count: 2 } },
    };
    const skipOccurrence = vi
      .fn<TaskEditorApiInterface['skipOccurrence']>()
      .mockResolvedValue({ type: 'skipped', task: skippedTask });
    const restoreProgress = vi
      .fn<TaskEditorApiInterface['restoreProgress']>()
      .mockResolvedValue({ type: 'restored', task });
    const { actor } = await startReadyEditor({ task, skipOccurrence, restoreProgress });

    actor.send({ type: 'occurrenceSkipConfirmed' });
    await vi.advanceTimersByTimeAsync(0);
    const afterSkip = actor.getSnapshot().context.draft;
    actor.send({ type: 'undoRequested' });
    await vi.advanceTimersByTimeAsync(0);
    const afterUndo = actor.getSnapshot().context.draft;

    expect(skipOccurrence).toHaveBeenCalledExactlyOnceWith(
      { id: task.id },
      expect.any(AbortSignal)
    );
    expect([afterSkip.due.date, afterSkip.repeat.endCount]).toEqual(['2026-12-17', '2']);
    expect(restoreProgress).toHaveBeenCalledExactlyOnceWith(
      {
        id: task.id,
        status: 'ready',
        steps: [{ id: stepId, status: 'ready', timeSpentSeconds: null }],
        due: { date: '2026-12-16', time: null },
        repeat,
      },
      expect.any(AbortSignal)
    );
    expect([afterUndo.due.date, afterUndo.repeat.endCount]).toEqual(['2026-12-16', '3']);
  });

  it('shows the refusal when the repeat has no later date, and the unconfirmed skip when the server does not answer', async () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Take antibiotics',
      status: 'ready' as const,
      due: { date: '2026-12-16', time: null },
      repeat: {
        type: 'dueDates' as const,
        rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
        ends: { type: 'afterCount' as const, count: 1 },
      },
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Take antibiotics',
          estimateSeconds: 60,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const skipOccurrence = vi
      .fn<TaskEditorApiInterface['skipOccurrence']>()
      .mockResolvedValueOnce({ type: 'rejected', rejection: 'noLaterOccurrence' })
      .mockRejectedValueOnce(new Error('Network down'));
    const { actor } = await startReadyEditor({ task, skipOccurrence });

    actor.send({ type: 'occurrenceSkipConfirmed' });
    await vi.advanceTimersByTimeAsync(0);
    const refused = actor.getSnapshot().context;
    const refusal = [refused.rejection, refused.draft.due.date, refused.undoEntries.length];
    actor.send({ type: 'occurrenceSkipConfirmed' });
    await vi.advanceTimersByTimeAsync(0);

    expect(refusal).toEqual(['noLaterOccurrence', '2026-12-16', 0]);
    expect(actor.getSnapshot().context.unconfirmedChange).toBe('skip');
  });
});

describe('undoing the completion of a recurring task with times left', () => {
  it('brings back 3 times left after a completion counted it down to 2', async () => {
    const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const repeat = {
      type: 'dueDates' as const,
      rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
      ends: { type: 'afterCount' as const, count: 3 },
    };
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Take antibiotics',
      status: 'ready' as const,
      due: { date: '2026-12-16', time: null },
      repeat,
      steps: [
        {
          id: stepId,
          title: 'Take antibiotics',
          estimateSeconds: 60,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const restartedTask = {
      ...task,
      due: { date: '2026-12-17', time: null },
      repeat: { ...repeat, ends: { type: 'afterCount' as const, count: 2 } },
    };
    const completeTask = vi
      .fn<TaskEditorApiInterface['completeTask']>()
      .mockResolvedValue({ type: 'completed', task: restartedTask });
    const restoreProgress = vi
      .fn<TaskEditorApiInterface['restoreProgress']>()
      .mockResolvedValue({ type: 'restored', task });
    const { actor } = await startReadyEditor({ task, completeTask, restoreProgress });

    actor.send({ type: 'taskCompleteConfirmed' });
    await vi.advanceTimersByTimeAsync(0);
    const afterComplete = actor.getSnapshot().context.draft.repeat.endCount;
    actor.send({ type: 'undoRequested' });
    await vi.advanceTimersByTimeAsync(0);

    expect(afterComplete).toBe('2');
    expect(restoreProgress.mock.calls[0]?.[0].repeat).toEqual(repeat);
    expect(actor.getSnapshot().context.draft.repeat.endCount).toBe('3');
  });
});
