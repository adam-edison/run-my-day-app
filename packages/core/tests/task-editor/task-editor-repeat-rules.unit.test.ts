import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { startReadyEditor } from '../_fixtures/task-editor/ready-task-editor';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a repeat in the task editor machine', () => {
  it('keeps the repeat when the title changes, and saves it with the task', async () => {
    const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const repeat = {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: { frequency: 'weekly' as const, interval: 1, days: ['monday' as const] },
      ends: { type: 'never' as const },
    };
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      title: 'Take out recycling',
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      groups: [],
      due: { date: '2026-12-14', time: null, isOptional: false },
      repeat,
      steps: [
        {
          id: stepId,
          title: 'Take out recycling',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const { actor, taskApi } = await startReadyEditor({ task });
    const { draft } = actor.getSnapshot().context;

    actor.send({ type: 'titleChanged', draft: { ...draft, title: 'Take out the recycling' } });
    await vi.advanceTimersByTimeAsync(1000);

    expect(taskApi.saveTask).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        title: 'Take out the recycling',
        due: { date: '2026-12-14', time: null, isOptional: false },
        repeat,
      }),
      expect.any(AbortSignal)
    );
  });

  it('removes the repeat when the due date is cleared, and brings it back on undo', async () => {
    const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const repeat = {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: { frequency: 'weekly' as const, interval: 1, days: ['monday' as const] },
      ends: { type: 'never' as const },
    };
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      title: 'Take out recycling',
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      groups: [],
      due: { date: '2026-12-14', time: '19:00', isOptional: false },
      repeat,
      steps: [
        {
          id: stepId,
          title: 'Take out recycling',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const { actor, taskApi } = await startReadyEditor({ task });
    const { draft } = actor.getSnapshot().context;

    actor.send({
      type: 'dueChanged',
      draft: { ...draft, due: { date: '', time: '', isOptional: false } },
      timing: 'tapped',
    });
    await vi.advanceTimersByTimeAsync(0);

    expect(actor.getSnapshot().context.draft.repeat).toBeNull();
    expect(taskApi.saveTask).toHaveBeenLastCalledWith(
      expect.objectContaining({ due: null, repeat: null }),
      expect.any(AbortSignal)
    );

    actor.send({ type: 'undoRequested' });
    await vi.advanceTimersByTimeAsync(0);

    expect(actor.getSnapshot().context.draft).toMatchObject({
      due: { date: '2026-12-14', time: '19:00', isOptional: false },
      repeat,
    });
  });

  it('keeps the repeat when the task is canceled', async () => {
    const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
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
      title: 'Stretch',
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      groups: [],
      due: { date: '2026-12-11', time: null, isOptional: false },
      repeat,
      steps: [
        {
          id: stepId,
          title: 'Stretch',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const { actor, taskApi } = await startReadyEditor({ task });
    const { draft } = actor.getSnapshot().context;

    actor.send({ type: 'statusChanged', draft: { ...draft, status: 'canceled' } });
    await vi.advanceTimersByTimeAsync(0);

    expect(taskApi.saveTask).toHaveBeenLastCalledWith(
      expect.objectContaining({
        status: 'canceled',
        due: { date: '2026-12-11', time: null, isOptional: false },
        repeat,
      }),
      expect.any(AbortSignal)
    );
  });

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
        },
      ],
    };
    const { actor, taskApi } = await startReadyEditor({ task });
    const { draft } = actor.getSnapshot().context;

    actor.send({ type: 'statusChanged', draft: { ...draft, status: 'ready' } });
    await vi.advanceTimersByTimeAsync(0);

    expect(taskApi.saveTask).toHaveBeenLastCalledWith(
      expect.objectContaining({
        status: 'ready',
        due: { date: '2026-12-11', time: null, isOptional: false },
        repeat,
      }),
      expect.any(AbortSignal)
    );
  });
});
