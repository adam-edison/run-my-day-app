import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toTaskEditorStatus } from '../../src/task-editor/task-editor';
import { startReadyEditor } from '../_fixtures/task-editor/ready-task-editor';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('saving each change in the task editor machine', () => {
  it('saves a typed change one second after typing stops, with the latest text', async () => {
    const payStepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const editEventId = '5d0c8f1e-2a3b-4c5d-8e6f-7a8b9c0d1e2f';
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Pay rent',
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      due: null,
      repeat: null,
      steps: [
        {
          id: payStepId,
          title: 'Pay',
          estimateSeconds: 300,
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const steps = [
      {
        key: payStepId,
        title: 'Pay',
        estimateSeconds: 300,
        loopCount: 1,
        status: 'ready' as const,
      },
    ];
    const { actor, taskApi } = await startReadyEditor({ task, editEventId });

    actor.send({
      type: 'titleChanged',
      draft: {
        title: 'Pay',
        status: 'ready' as const,
        priority: 'none' as const,
        notes: '',
        steps,
        due: { date: '', time: '' },
        repeat: null,
      },
    });
    await vi.advanceTimersByTimeAsync(900);
    actor.send({
      type: 'titleChanged',
      draft: {
        title: 'Pay December rent',
        status: 'ready' as const,
        priority: 'none' as const,
        notes: '',
        steps,
        due: { date: '', time: '' },
        repeat: null,
      },
    });
    await vi.advanceTimersByTimeAsync(900);

    expect(taskApi.saveTask).not.toHaveBeenCalled();
    expect(toTaskEditorStatus(actor.getSnapshot()).saveStatus).toBe('saving');

    await vi.advanceTimersByTimeAsync(100);

    expect(taskApi.saveTask).toHaveBeenCalledExactlyOnceWith(
      {
        id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
        title: 'Pay December rent',
        priority: 'none',
        notes: '',
        steps: [{ id: payStepId, title: 'Pay', estimateSeconds: 300, loopCount: 1 }],
        due: null,
        repeat: null,
        editEventId,
      },
      expect.any(AbortSignal)
    );
    expect(toTaskEditorStatus(actor.getSnapshot()).saveStatus).toBe('saved');
  });

  it('saves a tapped change at once', async () => {
    const payStepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Pay rent',
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      due: null,
      repeat: null,
      steps: [
        {
          id: payStepId,
          title: 'Pay',
          estimateSeconds: 300,
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const { actor, taskApi } = await startReadyEditor({ task });
    const steps = [
      {
        key: payStepId,
        title: 'Pay',
        estimateSeconds: 600,
        loopCount: 1,
        status: 'ready' as const,
      },
    ];

    actor.send({
      type: 'stepsChanged',
      draft: {
        title: 'Pay rent',
        status: 'ready' as const,
        priority: 'none' as const,
        notes: '',
        steps,
        due: { date: '', time: '' },
        repeat: null,
      },
      timing: 'tapped',
    });

    expect(taskApi.saveTask).toHaveBeenCalledOnce();
  });

  it('waits while the title is empty, shows why, and saves once the title is valid again', async () => {
    const payStepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Pay rent',
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      due: null,
      repeat: null,
      steps: [
        {
          id: payStepId,
          title: 'Pay',
          estimateSeconds: 300,
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const steps = [
      {
        key: payStepId,
        title: 'Pay',
        estimateSeconds: 300,
        loopCount: 1,
        status: 'ready' as const,
      },
    ];
    const { actor, taskApi } = await startReadyEditor({ task });

    actor.send({
      type: 'titleChanged',
      draft: {
        title: ' ',
        status: 'ready' as const,
        priority: 'none' as const,
        notes: '',
        steps,
        due: { date: '', time: '' },
        repeat: null,
      },
    });
    await vi.advanceTimersByTimeAsync(5000);

    expect(taskApi.saveTask).not.toHaveBeenCalled();
    expect(toTaskEditorStatus(actor.getSnapshot()).saveStatus).toBe('invalid');
    expect(actor.getSnapshot().context.titleError).toBe('Enter a title.');

    actor.send({
      type: 'titleChanged',
      draft: {
        title: 'Pay',
        status: 'ready' as const,
        priority: 'none' as const,
        notes: '',
        steps,
        due: { date: '', time: '' },
        repeat: null,
      },
    });
    await vi.advanceTimersByTimeAsync(1000);

    expect(actor.getSnapshot().context.titleError).toBeNull();
    expect(taskApi.saveTask).toHaveBeenCalledOnce();
  });
});
