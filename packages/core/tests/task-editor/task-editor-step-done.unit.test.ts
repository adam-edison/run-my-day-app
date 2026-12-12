import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { TaskEditorApiInterface } from '../../src/task-editor/task-editor';
import { startReadyEditor } from '../_fixtures/task-editor/ready-task-editor';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('marking a step done in the task editor machine', () => {
  it('shows the task Done after its only step is marked done', async () => {
    const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Buy stamps',
      status: 'ready' as const,
      due: null,
      steps: [
        {
          id: stepId,
          title: 'Buy stamps',
          estimateSeconds: 1200,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const doneTask = {
      ...task,
      status: 'done' as const,
      steps: [
        {
          id: stepId,
          title: 'Buy stamps',
          estimateSeconds: 1200,
          status: 'done' as const,
          timeSpentSeconds: 2100,
        },
      ],
    };
    const markStepDone = vi
      .fn<TaskEditorApiInterface['markStepDone']>()
      .mockResolvedValue({ type: 'markedDone', task: doneTask });
    const { actor } = await startReadyEditor({ task, markStepDone });

    actor.send({ type: 'stepDoneConfirmed', stepId, timeSpentSeconds: 2100 });
    await vi.advanceTimersByTimeAsync(0);

    expect(markStepDone).toHaveBeenCalledExactlyOnceWith(
      { id: task.id, stepId, timeSpentSeconds: 2100 },
      expect.any(AbortSignal)
    );
    expect(actor.getSnapshot().context.draft.status).toBe('done');
    expect(actor.getSnapshot().context.draft.steps[0]?.status).toBe('done');
  });

  it('leaves the status out of a later save, so the save keeps the task Done', async () => {
    const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Buy stamps',
      status: 'ready' as const,
      due: null,
      steps: [
        {
          id: stepId,
          title: 'Buy stamps',
          estimateSeconds: 1200,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const doneTask = {
      ...task,
      status: 'done' as const,
      steps: [
        {
          id: stepId,
          title: 'Buy stamps',
          estimateSeconds: 1200,
          status: 'done' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const markStepDone = vi
      .fn<TaskEditorApiInterface['markStepDone']>()
      .mockResolvedValue({ type: 'markedDone', task: doneTask });
    const { actor, taskApi } = await startReadyEditor({ task, markStepDone });

    actor.send({ type: 'stepDoneConfirmed', stepId, timeSpentSeconds: null });
    await vi.advanceTimersByTimeAsync(0);
    const { draft } = actor.getSnapshot().context;
    actor.send({ type: 'titleChanged', draft: { ...draft, title: 'Buy stamps today' } });
    await vi.advanceTimersByTimeAsync(1000);

    expect(taskApi.saveTask).toHaveBeenLastCalledWith(
      expect.not.objectContaining({ status: expect.anything() }),
      expect.any(AbortSignal)
    );
  });

  it('sends the status when the user chooses another one', async () => {
    const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Buy stamps',
      status: 'ready' as const,
      due: null,
      steps: [
        {
          id: stepId,
          title: 'Buy stamps',
          estimateSeconds: 1200,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const { actor, taskApi } = await startReadyEditor({ task });
    const { draft } = actor.getSnapshot().context;

    actor.send({ type: 'statusChanged', draft: { ...draft, status: 'backlog' } });
    await vi.advanceTimersByTimeAsync(0);

    expect(taskApi.saveTask).toHaveBeenLastCalledWith(
      expect.objectContaining({ status: 'backlog' }),
      expect.any(AbortSignal)
    );
  });

  it('keeps the task Done and the step done when the user undoes an earlier rename', async () => {
    const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Buy stamps',
      status: 'ready' as const,
      due: null,
      steps: [
        {
          id: stepId,
          title: 'Buy stamps',
          estimateSeconds: 1200,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const doneTask = {
      ...task,
      title: 'Buy stamps today',
      status: 'done' as const,
      steps: [
        {
          id: stepId,
          title: 'Buy stamps',
          estimateSeconds: 1200,
          status: 'done' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const markStepDone = vi
      .fn<TaskEditorApiInterface['markStepDone']>()
      .mockResolvedValue({ type: 'markedDone', task: doneTask });
    const { actor } = await startReadyEditor({ task, markStepDone });
    const { draft } = actor.getSnapshot().context;

    actor.send({ type: 'titleChanged', draft: { ...draft, title: 'Buy stamps today' } });
    await vi.advanceTimersByTimeAsync(1000);
    actor.send({ type: 'stepDoneConfirmed', stepId, timeSpentSeconds: null });
    await vi.advanceTimersByTimeAsync(0);
    actor.send({ type: 'undoRequested' });

    expect(actor.getSnapshot().context.draft).toEqual(
      expect.objectContaining({ title: 'Buy stamps', status: 'done' })
    );
    expect(actor.getSnapshot().context.draft.steps[0]?.status).toBe('done');
  });

  it('ignores a step marked done while a change is still waiting to be saved', async () => {
    const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Buy stamps',
      status: 'ready' as const,
      due: null,
      steps: [
        {
          id: stepId,
          title: 'Buy stamps',
          estimateSeconds: 1200,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const { actor, taskApi } = await startReadyEditor({ task });
    const { draft } = actor.getSnapshot().context;

    actor.send({ type: 'titleChanged', draft: { ...draft, title: 'Buy stamps today' } });
    actor.send({ type: 'stepDoneConfirmed', stepId, timeSpentSeconds: null });

    expect(taskApi.markStepDone).not.toHaveBeenCalled();
  });
});
