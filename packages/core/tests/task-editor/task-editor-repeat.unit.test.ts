import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { startReadyEditor } from '../_fixtures/task-editor/ready-task-editor';
import { emptyRepeatDraft } from '../../src/task/task';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('changing the repeat rule in the task editor machine', () => {
  it('saves a tapped Custom choice at once, and a typed interval one second after typing stops', async () => {
    const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const editEventId = '5d0c8f1e-2a3b-4c5d-8e6f-7a8b9c0d1e2f';
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      repeat: null,
      title: 'Water plants',
      status: 'ready' as const,
      due: { date: '2026-12-18', time: null },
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
    const draft = {
      title: 'Water plants',
      status: 'ready' as const,
      steps: [
        { key: stepId, title: 'Fill the can', estimateSeconds: 120, status: 'ready' as const },
      ],
      due: { date: '2026-12-18', time: '' },
    };
    const { actor, taskApi } = await startReadyEditor({ task, editEventId });

    actor.send({
      type: 'repeatChanged',
      draft: {
        ...draft,
        repeat: {
          ...emptyRepeatDraft,
          preset: 'custom',
          type: 'completionDate',
          unit: 'days',
        },
      },
    });
    await vi.advanceTimersByTimeAsync(0);

    expect(taskApi.saveTask).toHaveBeenCalledTimes(1);

    actor.send({
      type: 'repeatChanged',
      draft: {
        ...draft,
        repeat: {
          ...emptyRepeatDraft,
          preset: 'custom',
          type: 'completionDate',
          unit: 'days',
          interval: '2',
        },
      },
    });
    await vi.advanceTimersByTimeAsync(300);
    actor.send({
      type: 'repeatChanged',
      draft: {
        ...draft,
        repeat: {
          ...emptyRepeatDraft,
          preset: 'custom',
          type: 'completionDate',
          unit: 'days',
          interval: '21',
        },
      },
    });
    await vi.advanceTimersByTimeAsync(900);

    expect(taskApi.saveTask).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(100);

    expect(taskApi.saveTask).toHaveBeenCalledTimes(2);
    expect(taskApi.saveTask).toHaveBeenLastCalledWith(
      {
        id: task.id,
        title: 'Water plants',
        steps: [{ id: stepId, title: 'Fill the can', estimateSeconds: 120 }],
        due: { date: '2026-12-18', time: null },
        repeat: {
          type: 'completionDate',
          interval: 21,
          unit: 'days',
          ends: { type: 'never' },
        },
        editEventId,
      },
      expect.any(AbortSignal)
    );
  });

  it('keeps Custom chosen after saving a repeat that matches the Weekly preset', async () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      repeat: {
        type: 'dueDates' as const,
        rule: { frequency: 'weekly' as const, interval: 1, days: ['friday' as const] },
        ends: { type: 'never' as const },
      },
      title: 'Water plants',
      status: 'ready' as const,
      due: { date: '2026-12-18', time: null },
      steps: [],
    };
    const { actor, taskApi } = await startReadyEditor({ task });
    const { draft } = actor.getSnapshot().context;

    expect(draft.repeat.preset).toBe('weekly');

    actor.send({
      type: 'repeatChanged',
      draft: { ...draft, repeat: { ...draft.repeat, preset: 'custom' } },
    });
    await vi.advanceTimersByTimeAsync(0);

    expect(taskApi.saveTask).not.toHaveBeenCalled();
    expect(actor.getSnapshot().context.draft.repeat.preset).toBe('custom');
  });

  it('saves a tapped repeat preset at once', async () => {
    const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      repeat: null,
      title: 'Water plants',
      status: 'ready' as const,
      due: { date: '2026-12-18', time: null },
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
    const { actor, taskApi } = await startReadyEditor({ task });

    actor.send({
      type: 'repeatChanged',
      draft: {
        title: 'Water plants',
        status: 'ready' as const,
        steps: [
          { key: stepId, title: 'Fill the can', estimateSeconds: 120, status: 'ready' as const },
        ],
        due: { date: '2026-12-18', time: '' },
        repeat: { ...emptyRepeatDraft, preset: 'weekly' },
      },
    });
    await vi.advanceTimersByTimeAsync(0);

    expect(taskApi.saveTask).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        repeat: {
          type: 'dueDates',
          rule: { frequency: 'weekly', interval: 1, days: ['friday'] },
          ends: { type: 'never' },
        },
      }),
      expect.any(AbortSignal)
    );
  });
});
