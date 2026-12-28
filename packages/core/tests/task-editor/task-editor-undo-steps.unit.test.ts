import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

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
      completionCount: 0,
      title: 'Clean kitchen',
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      groups: [],
      due: null,
      repeat: null,
      steps: [
        {
          id: dishesId,
          title: 'Dishes',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'ready' as const,
          timeSpentSeconds: null,
          finishedRounds: 0,
          finishedLoops: 0,
        },
        {
          id: floorId,
          title: 'Floor',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'ready' as const,
          timeSpentSeconds: null,
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
    };
    const dishes = {
      key: dishesId,
      title: 'Dishes',
      estimateSeconds: 300,
      loopCount: 1,
      waitForDone: false,
      groupId: null,
      status: 'ready' as const,
      timeSpentSeconds: null,
      finishedRounds: 0,
      finishedLoops: 0,
    };
    const floor = {
      key: floorId,
      title: 'Floor',
      estimateSeconds: 300,
      loopCount: 1,
      waitForDone: false,
      groupId: null,
      status: 'ready' as const,
      timeSpentSeconds: null,
      finishedRounds: 0,
      finishedLoops: 0,
    };
    const longerDishes = {
      ...dishes,
      estimateSeconds: 600,
      loopCount: 1,
      waitForDone: false,
      groupId: null,
    };
    const noDue = { date: '', time: '', isOptional: false };
    const due = { date: '2026-12-18', time: '', isOptional: false };
    const { actor, taskApi } = await startReadyEditor({ task });

    actor.send({
      type: 'stepsChanged',
      draft: {
        title: 'Clean kitchen',
        status: 'ready' as const,
        priority: 'none' as const,
        categoryId: null,
        tagIds: [],
        notes: '',
        groups: [],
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
        categoryId: null,
        tagIds: [],
        notes: '',
        groups: [],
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
        categoryId: null,
        tagIds: [],
        notes: '',
        groups: [],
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
      categoryId: null,
      tagIds: [],
      notes: '',
      groups: [],
      steps: [longerDishes, floor],
      due: noDue,
      repeat: null,
    });

    actor.send({ type: 'undoRequested' });
    await vi.advanceTimersByTimeAsync(0);

    expect(actor.getSnapshot().context.draft.steps).toEqual([dishes, floor]);
    expect(taskApi.saveTask).toHaveBeenLastCalledWith(
      expect.objectContaining({
        stepChanges: expect.objectContaining({
          steps: {
            added: [],
            changed: [{ id: dishesId, estimateSeconds: 300 }],
            deletedIds: [],
          },
        }),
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
      categoryId: null,
      tagIds: [],
      notes: '',
      groups: [],
      steps: [floor, longerDishes],
      due,
      repeat: null,
    });
  });
});
