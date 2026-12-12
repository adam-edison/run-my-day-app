import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toTaskEditorStatus } from '../../src/task-editor/task-editor';
import { startReadyEditor } from '../_fixtures/task-editor/ready-task-editor';
import { emptyRepeatDraft } from '../../src/task/task';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('leaving and deleting in the task editor machine', () => {
  it('leaves at once when every change is saved', async () => {
    const payStepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      repeat: null,
      title: 'Pay rent',
      status: 'ready' as const,
      due: null,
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
    const { actor } = await startReadyEditor({ task });

    actor.send({ type: 'leaveRequested' });

    expect(actor.getSnapshot().status).toBe('done');
  });

  it('saves a change still waiting for typing to stop, then leaves', async () => {
    const payStepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      repeat: null,
      title: 'Pay rent',
      status: 'ready' as const,
      due: null,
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
    const { actor, taskApi } = await startReadyEditor({ task });

    actor.send({
      type: 'titleChanged',
      draft: {
        title: 'Pay December rent',
        repeat: emptyRepeatDraft,
        status: 'ready' as const,
        steps,
        due: { date: '', time: '' },
      },
    });
    actor.send({ type: 'leaveRequested' });

    expect(taskApi.saveTask).toHaveBeenCalledOnce();

    await vi.advanceTimersByTimeAsync(0);

    expect(actor.getSnapshot().status).toBe('done');
  });

  it('asks before leaving with an invalid change, and leaves without it when told to', async () => {
    const payStepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      repeat: null,
      title: 'Pay rent',
      status: 'ready' as const,
      due: null,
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
    const { actor, taskApi } = await startReadyEditor({ task });

    actor.send({
      type: 'titleChanged',
      draft: {
        title: '',
        repeat: emptyRepeatDraft,
        status: 'ready' as const,
        steps,
        due: { date: '', time: '' },
      },
    });
    actor.send({ type: 'leaveRequested' });

    expect(toTaskEditorStatus(actor.getSnapshot()).phase).toBe('confirmingLeave');

    actor.send({ type: 'leaveCanceled' });

    expect(toTaskEditorStatus(actor.getSnapshot())).toMatchObject({
      phase: 'ready',
      saveStatus: 'invalid',
    });

    actor.send({ type: 'leaveRequested' });
    actor.send({ type: 'changesDiscarded' });

    expect(actor.getSnapshot().status).toBe('done');
    expect(taskApi.saveTask).not.toHaveBeenCalled();
  });

  it('asks before leaving when the server has not confirmed the last change', async () => {
    const payStepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      repeat: null,
      title: 'Pay rent',
      status: 'ready' as const,
      due: null,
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
    const saveTask = vi.fn().mockRejectedValue(new Error('Offline'));
    const { actor } = await startReadyEditor({ task, saveTask });

    actor.send({
      type: 'titleChanged',
      draft: {
        title: 'Pay December rent',
        repeat: emptyRepeatDraft,
        status: 'ready' as const,
        steps,
        due: { date: '', time: '' },
      },
    });
    actor.send({ type: 'leaveRequested' });
    await vi.advanceTimersByTimeAsync(0);

    expect(toTaskEditorStatus(actor.getSnapshot())).toMatchObject({
      phase: 'confirmingLeave',
      saveStatus: 'retrying',
    });
  });

  it('stops saving once a delete is confirmed', async () => {
    const payStepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      repeat: null,
      title: 'Pay rent',
      status: 'ready' as const,
      due: null,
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
    const { actor, taskApi } = await startReadyEditor({ task });

    actor.send({
      type: 'titleChanged',
      draft: {
        title: 'Pay December rent',
        repeat: emptyRepeatDraft,
        status: 'ready' as const,
        steps,
        due: { date: '', time: '' },
      },
    });
    actor.send({ type: 'deleteRequested' });
    actor.send({ type: 'deleteConfirmed' });
    await vi.advanceTimersByTimeAsync(2000);

    expect(taskApi.saveTask).not.toHaveBeenCalled();
    expect(taskApi.deleteTask).toHaveBeenCalledOnce();
    expect(actor.getSnapshot().status).toBe('done');
  });
});
