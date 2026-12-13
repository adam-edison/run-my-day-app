import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { startReadyEditor } from '../_fixtures/task-editor/ready-task-editor';
import { emptyRepeatDraft } from '../../src/task/task';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('moving the due date of a repeating task in the task editor machine', () => {
  it('keeps "Weekly" on Thursday when the due date moves from Thursday the 17th to Monday the 21st', async () => {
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
    const { actor, taskApi } = await startReadyEditor({ task });

    actor.send({
      type: 'repeatChanged',
      draft: {
        title: 'Take out recycling',
        status: 'ready' as const,
        steps: [
          {
            key: stepId,
            title: 'Take out recycling',
            estimateSeconds: 300,
            status: 'ready' as const,
          },
        ],
        due: { date: '2026-12-17', time: '' },
        repeat: { ...emptyRepeatDraft, preset: 'weekly' },
      },
    });
    await vi.advanceTimersByTimeAsync(0);
    actor.send({
      type: 'dueChanged',
      draft: { ...actor.getSnapshot().context.draft, due: { date: '2026-12-21', time: '' } },
    });
    await vi.advanceTimersByTimeAsync(1000);

    expect(vi.mocked(taskApi.saveTask).mock.calls.map(([request]) => request.repeat)).toEqual([
      {
        type: 'dueDates',
        rule: { frequency: 'weekly', interval: 1, days: ['thursday'] },
        ends: { type: 'never' },
      },
      {
        type: 'dueDates',
        rule: { frequency: 'weekly', interval: 1, days: ['thursday'] },
        ends: { type: 'never' },
      },
    ]);
    expect(actor.getSnapshot().context.draft.repeat.preset).toBe('custom');
  });
});
