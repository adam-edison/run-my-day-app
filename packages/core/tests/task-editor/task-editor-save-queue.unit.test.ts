import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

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
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Pay rent',
      due: null,
      steps: [{ id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Pay', estimateSeconds: 300 }],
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
      {
        key: 'pay',
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Pay',
        estimateSeconds: 300,
      },
    ];

    actor.send({ type: 'selectStarted' });

    actor.send({
      type: 'pasted',
      draft: { title: 'Pay rent', steps, due: { date: '2026-12-18', time: '' } },
    });
    actor.send({
      type: 'titleChanged',
      draft: { title: 'Pay the rent', steps, due: { date: '2026-12-18', time: '' } },
    });
    pendingSaves[0]?.({
      type: 'saved',
      savedTask: { task, editEventId: '9b1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f' },
    });
    await vi.advanceTimersByTimeAsync(0);

    expect(saveTask).toHaveBeenCalledTimes(2);
    expect(saveTask.mock.calls[1]?.[0]).toMatchObject({
      title: 'Pay the rent',
      due: { date: '2026-12-18', time: null },
      editEventId: '9b1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
    });
  });

  it('sends the step ID the server gave a new step with each later save', async () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Pay rent',
      due: null,
      steps: [{ id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Pay', estimateSeconds: 300 }],
    };
    const savedTask = {
      ...task,
      steps: [
        ...task.steps,
        { id: '8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60', title: 'Step 2', estimateSeconds: 300 },
      ],
    };
    const saveTask = vi
      .fn()
      .mockResolvedValue({ type: 'saved', savedTask: { task: savedTask, editEventId: null } });
    const { actor } = await startReadyEditor({ task, saveTask });
    const first = {
      key: 'pay',
      id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      title: 'Pay',
      estimateSeconds: 300,
    };
    const added = { key: 'new-1', title: 'Step 2', estimateSeconds: 300 };

    actor.send({
      type: 'stepsChanged',
      draft: { title: 'Pay rent', steps: [first, added], due: { date: '', time: '' } },
      timing: 'tapped',
    });
    await vi.advanceTimersByTimeAsync(0);
    actor.send({
      type: 'stepsChanged',
      draft: { title: 'Pay rent', steps: [added, first], due: { date: '', time: '' } },
      timing: 'tapped',
    });
    await vi.advanceTimersByTimeAsync(0);

    expect(saveTask.mock.calls[1]?.[0].steps).toEqual([
      { id: '8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60', title: 'Step 2', estimateSeconds: 300 },
      { id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Pay', estimateSeconds: 300 },
    ]);
  });

  it('retries an unconfirmed save after 1 second, then after 2 seconds', async () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Pay rent',
      due: null,
      steps: [{ id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Pay', estimateSeconds: 300 }],
    };
    const saveTask = vi.fn().mockRejectedValue(new Error('Offline'));
    const { actor } = await startReadyEditor({ task, saveTask });
    const steps = [
      {
        key: 'pay',
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Pay',
        estimateSeconds: 300,
      },
    ];

    actor.send({ type: 'selectStarted' });

    actor.send({
      type: 'pasted',
      draft: { title: 'Pay rent', steps, due: { date: '2026-12-18', time: '' } },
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
