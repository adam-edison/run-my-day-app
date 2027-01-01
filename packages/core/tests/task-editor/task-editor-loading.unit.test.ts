import { describe, expect, it, vi } from 'vitest';
import { createActor } from 'xstate';

import { createTaskEditorMachine } from '../../src/task-editor/task-editor';

describe('loading the task editor', () => {
  it('loads the day and time settings together with the task', async () => {
    const task = {
      id: '8b1d2e3f-4a5b-4c6d-8e9f-0a1b2c3d4e5f',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      groups: [],
      due: null,
      title: 'Renew passport',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Renew passport',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
    };
    const version = {
      effectiveFrom: '2026-12-01T00:00:00.000Z',
      dayStartsAt: '04:00',
      timeZoneMode: 'fixed' as const,
      timeZone: 'Asia/Tokyo',
      firstDayOfWeek: 'sunday' as const,
    };
    const taskApi = {
      getTask: vi.fn().mockResolvedValue({ type: 'loaded', task }),
      saveTask: vi.fn(),
      markStepDone: vi.fn(),
      setStepReady: vi.fn(),
      completeTask: vi.fn(),
      restoreProgress: vi.fn(),
      undoCompletion: vi.fn(),
      deleteTask: vi.fn(),
    };
    const dayAndTimeApi = { listDayAndTimeHistory: vi.fn().mockResolvedValue([version]) };
    const actor = createActor(
      createTaskEditorMachine(
        { taskApi, dayAndTimeApi },
        { copySteps: vi.fn(), createId: vi.fn() },
        { id: task.id, editEventId: '4d6f8a0b-3e5a-4c7d-9e1f-2a3b4c5d6e7f' }
      )
    ).start();

    await vi.waitFor(() => expect(actor.getSnapshot().matches('open')).toBe(true));

    expect(actor.getSnapshot().context.dayAndTimeHistory).toEqual([version]);
  });

  it('fails to load when the day and time settings fail, and loads both again on retry', async () => {
    const task = {
      id: '8b1d2e3f-4a5b-4c6d-8e9f-0a1b2c3d4e5f',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      due: null,
      title: 'Renew passport',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Renew passport',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
    };
    const taskApi = {
      getTask: vi.fn().mockResolvedValue({ type: 'loaded', task }),
      saveTask: vi.fn(),
      markStepDone: vi.fn(),
      setStepReady: vi.fn(),
      completeTask: vi.fn(),
      restoreProgress: vi.fn(),
      undoCompletion: vi.fn(),
      deleteTask: vi.fn(),
    };
    const dayAndTimeApi = {
      listDayAndTimeHistory: vi
        .fn()
        .mockRejectedValueOnce(new Error('offline'))
        .mockResolvedValueOnce([]),
    };
    const actor = createActor(
      createTaskEditorMachine(
        { taskApi, dayAndTimeApi },
        { copySteps: vi.fn(), createId: vi.fn() },
        { id: task.id, editEventId: '4d6f8a0b-3e5a-4c7d-9e1f-2a3b4c5d6e7f' }
      )
    ).start();

    await vi.waitFor(() => expect(actor.getSnapshot().value).toBe('loadFailed'));
    actor.send({ type: 'retried' });

    await vi.waitFor(() => expect(actor.getSnapshot().matches('open')).toBe(true));
    expect(taskApi.getTask).toHaveBeenCalledTimes(2);
    expect(dayAndTimeApi.listDayAndTimeHistory).toHaveBeenCalledTimes(2);
  });

  it('loads the task again after an error when newer data arrives', async () => {
    const task = {
      id: '8b1d2e3f-4a5b-4c6d-8e9f-0a1b2c3d4e5f',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      due: null,
      title: 'Renew passport',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Renew passport',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
    };
    const taskApi = {
      getTask: vi
        .fn()
        .mockRejectedValueOnce(new Error('offline'))
        .mockResolvedValue({ type: 'loaded', task }),
      saveTask: vi.fn(),
      markStepDone: vi.fn(),
      setStepReady: vi.fn(),
      completeTask: vi.fn(),
      restoreProgress: vi.fn(),
      undoCompletion: vi.fn(),
      deleteTask: vi.fn(),
    };
    const dayAndTimeApi = { listDayAndTimeHistory: vi.fn().mockResolvedValue([]) };
    const actor = createActor(
      createTaskEditorMachine(
        { taskApi, dayAndTimeApi },
        { copySteps: vi.fn(), createId: vi.fn() },
        { id: task.id, editEventId: '4d6f8a0b-3e5a-4c7d-9e1f-2a3b4c5d6e7f' }
      )
    ).start();

    await vi.waitFor(() => expect(actor.getSnapshot().value).toBe('loadFailed'));
    actor.send({ type: 'refreshed' });

    await vi.waitFor(() => expect(actor.getSnapshot().matches('open')).toBe(true));
    expect(actor.getSnapshot().context.draft.title).toBe('Renew passport');
  });

  it('finds a task that arrives while the editor still looks for it', async () => {
    const task = {
      id: '8b1d2e3f-4a5b-4c6d-8e9f-0a1b2c3d4e5f',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      due: null,
      title: 'Renew passport',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Renew passport',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
    };
    const taskApi = {
      getTask: vi
        .fn()
        .mockReturnValueOnce(new Promise(() => undefined))
        .mockResolvedValue({ type: 'loaded', task }),
      saveTask: vi.fn(),
      markStepDone: vi.fn(),
      setStepReady: vi.fn(),
      completeTask: vi.fn(),
      restoreProgress: vi.fn(),
      undoCompletion: vi.fn(),
      deleteTask: vi.fn(),
    };
    const dayAndTimeApi = { listDayAndTimeHistory: vi.fn().mockResolvedValue([]) };
    const actor = createActor(
      createTaskEditorMachine(
        { taskApi, dayAndTimeApi },
        { copySteps: vi.fn(), createId: vi.fn() },
        { id: task.id, editEventId: '4d6f8a0b-3e5a-4c7d-9e1f-2a3b4c5d6e7f' }
      )
    ).start();

    await vi.waitFor(() => expect(taskApi.getTask).toHaveBeenCalledOnce());
    actor.send({ type: 'refreshed' });

    await vi.waitFor(() => expect(actor.getSnapshot().matches('open')).toBe(true));
    expect(actor.getSnapshot().context.draft.title).toBe('Renew passport');
  });
});
