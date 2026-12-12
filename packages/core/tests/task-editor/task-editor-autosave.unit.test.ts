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
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Pay rent',
      due: null,
      steps: [{ id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Pay', estimateSeconds: 300 }],
    };
    const steps = [
      {
        key: 'pay',
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Pay',
        estimateSeconds: 300,
      },
    ];
    const { actor, taskApi } = await startReadyEditor({ task });

    actor.send({
      type: 'titleChanged',
      draft: { title: 'Pay', steps, due: { date: '', time: '' } },
    });
    await vi.advanceTimersByTimeAsync(900);
    actor.send({
      type: 'titleChanged',
      draft: { title: 'Pay December rent', steps, due: { date: '', time: '' } },
    });
    await vi.advanceTimersByTimeAsync(900);

    expect(taskApi.saveTask).not.toHaveBeenCalled();
    expect(toTaskEditorStatus(actor.getSnapshot()).saveStatus).toBe('saving');

    await vi.advanceTimersByTimeAsync(100);

    expect(taskApi.saveTask).toHaveBeenCalledExactlyOnceWith(
      {
        id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
        title: 'Pay December rent',
        steps: [{ id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Pay', estimateSeconds: 300 }],
        due: null,
        editEventId: null,
      },
      expect.any(AbortSignal)
    );
    expect(toTaskEditorStatus(actor.getSnapshot()).saveStatus).toBe('saved');
  });

  it('saves a tapped change at once', async () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Pay rent',
      due: null,
      steps: [{ id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Pay', estimateSeconds: 300 }],
    };
    const { actor, taskApi } = await startReadyEditor({ task });
    const steps = [
      {
        key: 'pay',
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Pay',
        estimateSeconds: 600,
      },
    ];

    actor.send({
      type: 'stepsChanged',
      draft: { title: 'Pay rent', steps, due: { date: '', time: '' } },
      timing: 'tapped',
    });

    expect(taskApi.saveTask).toHaveBeenCalledOnce();
  });

  it('waits while the title is empty, shows why, and saves once the title is valid again', async () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Pay rent',
      due: null,
      steps: [{ id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Pay', estimateSeconds: 300 }],
    };
    const steps = [
      {
        key: 'pay',
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Pay',
        estimateSeconds: 300,
      },
    ];
    const { actor, taskApi } = await startReadyEditor({ task });

    actor.send({ type: 'titleChanged', draft: { title: ' ', steps, due: { date: '', time: '' } } });
    await vi.advanceTimersByTimeAsync(5000);

    expect(taskApi.saveTask).not.toHaveBeenCalled();
    expect(toTaskEditorStatus(actor.getSnapshot()).saveStatus).toBe('invalid');
    expect(actor.getSnapshot().context.titleError).toBe('Enter a title.');

    actor.send({
      type: 'titleChanged',
      draft: { title: 'Pay', steps, due: { date: '', time: '' } },
    });
    await vi.advanceTimersByTimeAsync(1000);

    expect(actor.getSnapshot().context.titleError).toBeNull();
    expect(taskApi.saveTask).toHaveBeenCalledOnce();
  });
});
