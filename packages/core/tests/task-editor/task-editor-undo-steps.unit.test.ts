import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createActor } from 'xstate';

import { createTaskEditorMachine, toTaskEditorStatus } from '../../src/task-editor/task-editor';
import { startReadyEditor } from '../_fixtures/task-editor/ready-task-editor';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('undoing step changes in the task editor machine', () => {
  it('undoes and redoes a step length change, a move, and a due date change', async () => {
    const dishesId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const floorId = '8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60';
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      title: 'Clean kitchen',
      status: 'ready' as const,
      priority: 'none' as const,
      due: null,
      repeat: null,
      steps: [
        {
          id: dishesId,
          title: 'Dishes',
          estimateSeconds: 300,
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
        {
          id: floorId,
          title: 'Floor',
          estimateSeconds: 300,
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const dishes = {
      key: dishesId,
      title: 'Dishes',
      estimateSeconds: 300,
      loopCount: 1,
      status: 'ready' as const,
    };
    const floor = {
      key: floorId,
      title: 'Floor',
      estimateSeconds: 300,
      loopCount: 1,
      status: 'ready' as const,
    };
    const longerDishes = { ...dishes, estimateSeconds: 600, loopCount: 1 };
    const noDue = { date: '', time: '' };
    const due = { date: '2026-12-18', time: '' };
    const { actor, taskApi } = await startReadyEditor({ task });

    actor.send({
      type: 'stepsChanged',
      draft: {
        title: 'Clean kitchen',
        status: 'ready' as const,
        priority: 'none' as const,
        steps: [longerDishes, floor],
        due: noDue,
        repeat: null,
      },
      timing: 'tapped',
    });
    actor.send({
      type: 'stepsChanged',
      draft: {
        title: 'Clean kitchen',
        status: 'ready' as const,
        priority: 'none' as const,
        steps: [floor, longerDishes],
        due: noDue,
        repeat: null,
      },
      timing: 'tapped',
    });
    actor.send({
      type: 'dueChanged',
      timing: 'typed',
      draft: {
        title: 'Clean kitchen',
        status: 'ready' as const,
        priority: 'none' as const,
        steps: [floor, longerDishes],
        due,
        repeat: null,
      },
    });
    await vi.advanceTimersByTimeAsync(1000);
    actor.send({ type: 'undoRequested' });
    actor.send({ type: 'undoRequested' });

    expect(actor.getSnapshot().context.draft).toEqual({
      title: 'Clean kitchen',
      status: 'ready',
      priority: 'none',
      steps: [longerDishes, floor],
      due: noDue,
      repeat: null,
    });

    actor.send({ type: 'undoRequested' });
    await vi.advanceTimersByTimeAsync(0);

    expect(actor.getSnapshot().context.draft.steps).toEqual([dishes, floor]);
    expect(taskApi.saveTask).toHaveBeenLastCalledWith(
      expect.objectContaining({
        steps: [
          { id: dishesId, title: 'Dishes', estimateSeconds: 300, loopCount: 1 },
          { id: floorId, title: 'Floor', estimateSeconds: 300, loopCount: 1 },
        ],
      }),
      expect.any(AbortSignal)
    );

    actor.send({ type: 'redoRequested' });
    actor.send({ type: 'redoRequested' });
    actor.send({ type: 'redoRequested' });

    expect(actor.getSnapshot().context.draft).toEqual({
      title: 'Clean kitchen',
      status: 'ready',
      priority: 'none',
      steps: [floor, longerDishes],
      due,
      repeat: null,
    });
  });

  it('starts each opening of the editor with nothing to undo', async () => {
    const dishesId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      title: 'Clean kitchen',
      status: 'ready' as const,
      priority: 'none' as const,
      due: null,
      repeat: null,
      steps: [
        {
          id: dishesId,
          title: 'Dishes',
          estimateSeconds: 300,
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const steps = [
      {
        key: dishesId,
        title: 'Dishes',
        estimateSeconds: 300,
        loopCount: 1,
        status: 'ready' as const,
      },
    ];
    const due = { date: '', time: '' };
    const { actor, taskApi } = await startReadyEditor({ task });

    actor.send({
      type: 'titleChanged',
      draft: {
        title: 'Clean the kitchen',
        status: 'ready' as const,
        priority: 'none' as const,
        steps,
        due,
        repeat: null,
      },
    });
    actor.send({ type: 'leaveRequested' });
    await vi.advanceTimersByTimeAsync(0);
    const reopened = createActor(
      createTaskEditorMachine(
        { taskApi, dayAndTimeApi: { listDayAndTimeHistory: vi.fn().mockResolvedValue([]) } },
        { copySteps: vi.fn() },
        {
          id: task.id,
          editEventId: '4d6f8a0b-3e5a-4c7d-9e1f-2a3b4c5d6e7f',
        }
      )
    );
    reopened.start();
    await vi.advanceTimersByTimeAsync(0);

    expect(toTaskEditorStatus(reopened.getSnapshot())).toMatchObject({
      phase: 'ready',
      canUndo: false,
    });
    reopened.stop();
  });
});
