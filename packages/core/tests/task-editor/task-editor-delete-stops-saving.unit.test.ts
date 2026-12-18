import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toTaskEditorStatus } from '../../src/task-editor/task-editor';
import { startReadyEditor } from '../_fixtures/task-editor/ready-task-editor';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('deleting in the task editor machine', () => {
  it('stops saving once a delete is confirmed', async () => {
    const payStepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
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
          waitForDone: false,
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
        waitForDone: false,
        status: 'ready' as const,
      },
    ];
    const { actor, taskApi } = await startReadyEditor({ task });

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
    actor.send({ type: 'deleteRequested' });
    actor.send({ type: 'deleteConfirmed' });
    await vi.advanceTimersByTimeAsync(2000);

    expect(taskApi.saveTask).not.toHaveBeenCalled();
    expect(taskApi.deleteTask).toHaveBeenCalledOnce();
    expect(actor.getSnapshot().status).toBe('done');
  });

  it('returns to the save state it had before a delete that the server refused', async () => {
    const payStepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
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
          waitForDone: false,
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
