import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toTaskEditorStatus } from '../../src/task-editor/task-editor';
import { startReadyEditor } from '../_fixtures/task-editor/ready-task-editor';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('how leaving and deleting end in the task editor machine', () => {
  it('waits for a save in progress to finish, then leaves', async () => {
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
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const pendingSaves: ((result: unknown) => void)[] = [];
    const saveTask = vi
      .fn()
      .mockImplementation(() => new Promise(resolve => pendingSaves.push(resolve)));
    const { actor } = await startReadyEditor({ task, saveTask });
    const steps = [
      {
        key: payStepId,
        title: 'Pay',
        estimateSeconds: 300,
        loopCount: 1,
        status: 'ready' as const,
      },
    ];

    actor.send({ type: 'selectStarted' });
    actor.send({
      type: 'pasted',
      draft: {
        title: 'Pay rent',
        status: 'ready' as const,
        priority: 'none' as const,
        steps,
        due: { date: '2026-12-18', time: '' },
        repeat: null,
      },
    });
    actor.send({ type: 'leaveRequested' });

    expect(actor.getSnapshot().status).toBe('active');

    pendingSaves[0]?.({ type: 'saved', savedTask: { task, editEventId: null } });
    await vi.advanceTimersByTimeAsync(0);

    expect(actor.getSnapshot().status).toBe('done');
  });

  it('asks before leaving when the server refuses the save that leaving waited for', async () => {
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
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const saveTask = vi.fn().mockResolvedValue({ type: 'rejected', rejection: 'unauthorized' });
    const { actor } = await startReadyEditor({ task, saveTask });
    const steps = [
      {
        key: payStepId,
        title: 'Pay',
        estimateSeconds: 300,
        loopCount: 1,
        status: 'ready' as const,
      },
    ];

    actor.send({
      type: 'titleChanged',
      draft: {
        title: 'Pay December rent',
        status: 'ready' as const,
        priority: 'none' as const,
        steps,
        due: { date: '', time: '' },
        repeat: null,
      },
    });
    actor.send({ type: 'leaveRequested' });
    await vi.advanceTimersByTimeAsync(0);

    expect(toTaskEditorStatus(actor.getSnapshot())).toMatchObject({
      phase: 'confirmingLeave',
      saveStatus: 'refused',
    });
  });

  it('leaves without asking further once a retry saves the change behind the leave question', async () => {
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
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const saveTask = vi
      .fn()
      .mockRejectedValueOnce(new Error('Offline'))
      .mockResolvedValue({ type: 'saved', savedTask: { task, editEventId: null } });
    const { actor } = await startReadyEditor({ task, saveTask });
    const steps = [
      {
        key: payStepId,
        title: 'Pay',
        estimateSeconds: 300,
        loopCount: 1,
        status: 'ready' as const,
      },
    ];

    actor.send({
      type: 'titleChanged',
      draft: {
        title: 'Pay December rent',
        status: 'ready' as const,
        priority: 'none' as const,
        steps,
        due: { date: '', time: '' },
        repeat: null,
      },
    });
    actor.send({ type: 'leaveRequested' });
    await vi.advanceTimersByTimeAsync(0);

    expect(toTaskEditorStatus(actor.getSnapshot()).phase).toBe('confirmingLeave');

    await vi.advanceTimersByTimeAsync(1000);

    expect(actor.getSnapshot().status).toBe('done');
  });

  it('returns to the save state it had before a delete that the server refused', async () => {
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
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const { actor, taskApi } = await startReadyEditor({ task });
    taskApi.deleteTask.mockResolvedValue({ type: 'rejected', rejection: 'forbidden' });

    actor.send({ type: 'deleteRequested' });
    actor.send({ type: 'deleteConfirmed' });
    await vi.advanceTimersByTimeAsync(0);

    expect(toTaskEditorStatus(actor.getSnapshot())).toMatchObject({
      phase: 'ready',
      saveStatus: 'saved',
    });
    expect(taskApi.saveTask).not.toHaveBeenCalled();
    expect(actor.getSnapshot().context.rejection).toBe('forbidden');
  });
});
