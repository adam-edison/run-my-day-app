import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { TaskEditorApiInterface } from '../../src/task-editor/task-editor';
import { startReadyEditor } from '../_fixtures/task-editor/ready-task-editor';
import { emptyRepeatDraft } from '../../src/task/task';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the start date of a repeat in the task editor machine', () => {
  it('starts "Weekly" on the due date it was set on, and keeps that start when the due date moves', async () => {
    const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      repeat: null,
      title: 'Take out recycling',
      status: 'ready' as const,
      due: { date: '2026-12-17', time: null },
      steps: [
        {
          id: stepId,
          title: 'Take out recycling',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const steps = [
      { key: stepId, title: 'Take out recycling', estimateSeconds: 300, status: 'ready' as const },
    ];
    const weekly = {
      rule: { frequency: 'weekly' as const, interval: 1, days: [] },
      basis: 'dueDate' as const,
      startDate: '2026-12-17',
    };
    const saveTask = vi.fn<TaskEditorApiInterface['saveTask']>().mockResolvedValue({
      type: 'saved',
      savedTask: { task: { ...task, repeat: weekly }, editEventId: null },
    });
    const { actor } = await startReadyEditor({ task, saveTask });

    actor.send({
      type: 'repeatChanged',
      draft: {
        title: 'Take out recycling',
        status: 'ready' as const,
        steps,
        due: { date: '2026-12-17', time: '' },
        repeat: { ...emptyRepeatDraft, preset: 'weekly' },
      },
    });
    await vi.advanceTimersByTimeAsync(0);
    actor.send({
      type: 'dueChanged',
      draft: {
        ...actor.getSnapshot().context.draft,
        due: { date: '2026-12-21', time: '' },
      },
    });
    await vi.advanceTimersByTimeAsync(1000);

    expect(saveTask.mock.calls.map(([request]) => request.repeat)).toEqual([
      {
        rule: { frequency: 'weekly', interval: 1, days: [] },
        basis: 'dueDate',
        startDate: '2026-12-17',
      },
      {
        rule: { frequency: 'weekly', interval: 1, days: [] },
        basis: 'dueDate',
        startDate: '2026-12-17',
      },
    ]);
  });
});
