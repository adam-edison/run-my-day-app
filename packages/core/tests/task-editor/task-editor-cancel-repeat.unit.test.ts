import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { TaskEditorApiInterface } from '../../src/task-editor/task-editor';
import { emptyRepeatDraft, toRepeatDraft } from '../../src/task/task';
import { startReadyEditor } from '../_fixtures/task-editor/ready-task-editor';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('canceling a recurring task in the task editor machine', () => {
  it('shows Does not repeat after the server removes the repeat of the canceled task', async () => {
    const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Water plants',
      status: 'ready' as const,
      due: { date: '2026-12-18', time: null },
      repeat: {
        type: 'dueDates' as const,
        rule: { frequency: 'weekly' as const, interval: 1, days: ['friday' as const] },
        ends: { type: 'never' as const },
      },
      steps: [
        {
          id: stepId,
          title: 'Fill the can',
          estimateSeconds: 120,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const canceledTask = { ...task, status: 'canceled' as const, repeat: null };
    const saveTask = vi
      .fn<TaskEditorApiInterface['saveTask']>()
      .mockResolvedValue({ type: 'saved', savedTask: { task: canceledTask, editEventId: null } });
    const { actor } = await startReadyEditor({ task, saveTask });

    actor.send({
      type: 'statusChanged',
      draft: {
        title: 'Water plants',
        status: 'canceled',
        steps: [
          { key: stepId, title: 'Fill the can', estimateSeconds: 120, status: 'ready' as const },
        ],
        due: { date: '2026-12-18', time: '' },
        repeat: toRepeatDraft(task.repeat, '2026-12-18'),
      },
    });
    await vi.advanceTimersByTimeAsync(0);

    expect(saveTask).toHaveBeenCalledTimes(1);
    expect(actor.getSnapshot().context.draft.repeat).toEqual(emptyRepeatDraft);
  });
});
