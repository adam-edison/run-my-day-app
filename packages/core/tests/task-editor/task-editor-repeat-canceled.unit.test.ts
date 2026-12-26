import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { startReadyEditor } from '../_fixtures/task-editor/ready-task-editor';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the repeat of a canceled task in the task editor machine', () => {
  it('keeps the repeat when a canceled task is set back to Ready', async () => {
    const repeat = {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
      ends: { type: 'never' as const },
    };
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      title: 'Stretch',
      status: 'canceled' as const,
      priority: 'none' as const,
      notes: '',
      groups: [],
      due: { date: '2026-12-11', time: null, isOptional: false },
      repeat,
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Stretch',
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
    const { actor, taskApi } = await startReadyEditor({ task });
    const { draft } = actor.getSnapshot().context;

    actor.send({ type: 'statusChanged', draft: { ...draft, status: 'ready' } });
    await vi.advanceTimersByTimeAsync(0);

    expect(vi.mocked(taskApi.saveTask).mock.calls.map(([request]) => request.status)).toEqual([
      'ready',
    ]);
    expect(actor.getSnapshot().context.draft).toMatchObject({
      due: { date: '2026-12-11', time: '', isOptional: false },
      repeat,
    });
  });
});
