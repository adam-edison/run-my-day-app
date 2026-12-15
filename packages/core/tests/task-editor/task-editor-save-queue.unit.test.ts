import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { UpdateTaskRequest } from '../../src/task/task';
import { toTaskEditorStatus } from '../../src/task-editor/task-editor';
import { startReadyEditor } from '../_fixtures/task-editor/ready-task-editor';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('queued and retried saves in the task editor machine', () => {
  it('saves a change made during a save once that save finishes, with the edit event it started', async () => {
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
    const pendingSaves: ((result: unknown) => void)[] = [];
    const saveTask = vi
      .fn()
      .mockImplementationOnce(() => new Promise(resolve => pendingSaves.push(resolve)))
      .mockResolvedValue({
        type: 'saved',
        savedTask: { task, editEventId: '9b1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f' },
      });
    const { actor } = await startReadyEditor({ task, saveTask });
    const steps = [
      { key: payStepId, title: 'Pay', estimateSeconds: 300, status: 'ready' as const },
    ];

    actor.send({ type: 'selectStarted' });

    actor.send({
      type: 'pasted',
      draft: {
        title: 'Pay rent',
        status: 'ready' as const,
        priority: 'none' as const,
        steps,
        due: { date: '2026-12-18', time: '', isOptional: false },
        repeat: null,
      },
    });
    actor.send({
      type: 'titleChanged',
      draft: {
        title: 'Pay the rent',
        status: 'ready' as const,
        priority: 'none' as const,
        steps,
        due: { date: '2026-12-18', time: '', isOptional: false },
        repeat: null,
      },
    });
    pendingSaves[0]?.({
      type: 'saved',
      savedTask: { task, editEventId: '9b1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f' },
    });
    await vi.advanceTimersByTimeAsync(0);

    expect(saveTask).toHaveBeenCalledTimes(2);
    expect(saveTask.mock.calls[1]?.[0]).toMatchObject({
      title: 'Pay the rent',
      due: { date: '2026-12-18', time: null, isOptional: false },
      repeat: null,
      editEventId: '9b1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
    });
  });

  it('sends the same step IDs and edit event ID when it retries a save that the server stored', async () => {
    const payStepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const addedStepId = '8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60';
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
    const editEventId = '5d0c8f1e-2a3b-4c5d-8e6f-7a8b9c0d1e2f';
    const storedSteps: { id?: string; title: string }[][] = [];
    const saveTask = vi.fn(async (request: UpdateTaskRequest) => {
      const steps = request.steps.map(({ id, title }) => ({ id, title }));
      storedSteps.push(steps);

      if (storedSteps.length === 1) {
        throw new Error('The answer did not arrive');
      }

      return { type: 'saved' as const, savedTask: { task, editEventId: request.editEventId } };
    });
    const { actor } = await startReadyEditor({ task, saveTask, editEventId });
    const steps = [
      { key: payStepId, title: 'Pay', estimateSeconds: 300, status: 'ready' as const },
      { key: addedStepId, title: 'Step 2', estimateSeconds: 300, status: 'ready' as const },
    ];

    actor.send({
      type: 'stepsChanged',
      draft: {
        title: 'Pay rent',
        status: 'ready' as const,
        priority: 'none' as const,
        steps,
        due: { date: '', time: '', isOptional: false },
        repeat: null,
      },
      timing: 'tapped',
    });
    await vi.advanceTimersByTimeAsync(1000);

    expect(storedSteps).toEqual([
      [
        { id: payStepId, title: 'Pay' },
        { id: addedStepId, title: 'Step 2' },
      ],
      [
        { id: payStepId, title: 'Pay' },
        { id: addedStepId, title: 'Step 2' },
      ],
    ]);
    expect(saveTask.mock.calls[1]?.[0].editEventId).toBe(editEventId);
    expect(toTaskEditorStatus(actor.getSnapshot()).saveStatus).toBe('saved');
  });

  it('retries an unconfirmed save after 1 second, then after 2 seconds', async () => {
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
    const saveTask = vi.fn().mockRejectedValue(new Error('Offline'));
    const { actor } = await startReadyEditor({ task, saveTask });
    const steps = [
      { key: payStepId, title: 'Pay', estimateSeconds: 300, status: 'ready' as const },
    ];

    actor.send({ type: 'selectStarted' });

    actor.send({
      type: 'pasted',
      draft: {
        title: 'Pay rent',
        status: 'ready' as const,
        priority: 'none' as const,
        steps,
        due: { date: '2026-12-18', time: '', isOptional: false },
        repeat: null,
      },
    });
    await vi.advanceTimersByTimeAsync(0);

    expect(toTaskEditorStatus(actor.getSnapshot()).saveStatus).toBe('retrying');

    await vi.advanceTimersByTimeAsync(1000);

    expect(saveTask).toHaveBeenCalledTimes(2);

    await vi.advanceTimersByTimeAsync(1999);

    expect(saveTask).toHaveBeenCalledTimes(2);

    await vi.advanceTimersByTimeAsync(1);

    expect(saveTask).toHaveBeenCalledTimes(3);
  });
});
