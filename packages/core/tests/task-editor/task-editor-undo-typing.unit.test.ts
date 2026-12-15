import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toTaskEditorStatus } from '../../src/task-editor/task-editor';
import { startReadyEditor } from '../_fixtures/task-editor/ready-task-editor';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('undoing typed changes in the task editor machine', () => {
  it('undoes one burst of title typing at once, saves it, and redoes it', async () => {
    const payStepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Pay rent',
      status: 'ready' as const,
      priority: 'none' as const,
      due: null,
      repeat: null,
      steps: [
        {
          id: payStepId,
          title: 'Pay',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const steps = [
      { key: payStepId, title: 'Pay', estimateSeconds: 300, status: 'ready' as const },
    ];
    const due = { date: '', time: '', isOptional: false };
    const { actor, taskApi } = await startReadyEditor({ task });

    actor.send({
      type: 'titleChanged',
      draft: {
        title: 'Pay rent!',
        status: 'ready' as const,
        priority: 'none' as const,
        steps,
        due,
        repeat: null,
      },
    });
    await vi.advanceTimersByTimeAsync(500);
    actor.send({
      type: 'titleChanged',
      draft: {
        title: 'Pay rent!!',
        status: 'ready' as const,
        priority: 'none' as const,
        steps,
        due,
        repeat: null,
      },
    });
    actor.send({ type: 'undoRequested' });
    await vi.advanceTimersByTimeAsync(0);

    expect(actor.getSnapshot().context.draft.title).toBe('Pay rent');
    expect(taskApi.saveTask).toHaveBeenLastCalledWith(
      expect.objectContaining({ title: 'Pay rent' }),
      expect.any(AbortSignal)
    );
    expect(toTaskEditorStatus(actor.getSnapshot())).toMatchObject({
      canUndo: false,
      canRedo: true,
    });

    actor.send({ type: 'redoRequested' });
    await vi.advanceTimersByTimeAsync(0);

    expect(actor.getSnapshot().context.draft.title).toBe('Pay rent!!');
    expect(taskApi.saveTask).toHaveBeenLastCalledWith(
      expect.objectContaining({ title: 'Pay rent!!' }),
      expect.any(AbortSignal)
    );
  });

  it('starts a new undo step after 1 second without typing', async () => {
    const payStepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Pay rent',
      status: 'ready' as const,
      priority: 'none' as const,
      due: null,
      repeat: null,
      steps: [
        {
          id: payStepId,
          title: 'Pay',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const steps = [
      { key: payStepId, title: 'Pay', estimateSeconds: 300, status: 'ready' as const },
    ];
    const due = { date: '', time: '', isOptional: false };
    const { actor } = await startReadyEditor({ task });

    actor.send({
      type: 'titleChanged',
      draft: {
        title: 'Pay the rent',
        status: 'ready' as const,
        priority: 'none' as const,
        steps,
        due,
        repeat: null,
      },
    });
    await vi.advanceTimersByTimeAsync(1000);
    actor.send({
      type: 'titleChanged',
      draft: {
        title: 'Pay the rent now',
        status: 'ready' as const,
        priority: 'none' as const,
        steps,
        due,
        repeat: null,
      },
    });
    actor.send({ type: 'undoRequested' });

    expect(actor.getSnapshot().context.draft.title).toBe('Pay the rent');

    actor.send({ type: 'undoRequested' });

    expect(actor.getSnapshot().context.draft.title).toBe('Pay rent');
  });

  it('starts a new undo step when typing moves to a different field', async () => {
    const payStepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Pay rent',
      status: 'ready' as const,
      priority: 'none' as const,
      due: null,
      repeat: null,
      steps: [
        {
          id: payStepId,
          title: 'Pay',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const steps = [
      { key: payStepId, title: 'Pay', estimateSeconds: 300, status: 'ready' as const },
    ];
    const renamed = [
      { key: payStepId, title: 'Pay online', estimateSeconds: 300, status: 'ready' as const },
    ];
    const due = { date: '', time: '', isOptional: false };
    const { actor } = await startReadyEditor({ task });

    actor.send({
      type: 'titleChanged',
      draft: {
        title: 'Pay the rent',
        status: 'ready' as const,
        priority: 'none' as const,
        steps,
        due,
        repeat: null,
      },
    });
    actor.send({
      type: 'stepsChanged',
      draft: {
        title: 'Pay the rent',
        status: 'ready' as const,
        priority: 'none' as const,
        steps: renamed,
        due,
        repeat: null,
      },
      timing: 'typed',
    });
    actor.send({ type: 'undoRequested' });

    expect(actor.getSnapshot().context.draft).toMatchObject({ title: 'Pay the rent', steps });

    actor.send({ type: 'undoRequested' });

    expect(actor.getSnapshot().context.draft.title).toBe('Pay rent');
  });
});
