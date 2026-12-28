import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { startReadyEditor } from '../_fixtures/task-editor/ready-task-editor';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});
describe('undoing pasted and deleted steps in the task editor machine', () => {
  it('undoes a paste, unselects the removed steps, and redoes it', async () => {
    const dishesId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const pastedId = '8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60';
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
    const pasted = {
      key: pastedId,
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
    const due = { date: '', time: '', isOptional: false };
    const { actor } = await startReadyEditor({ task });

    actor.send({ type: 'selectStarted' });
    actor.send({
      type: 'draftReplaced',
      draft: {
        title: 'Clean kitchen',
        status: 'ready' as const,
        priority: 'none' as const,
        categoryId: null,
        tagIds: [],
        notes: '',
        groups: [],
        steps: [dishes, pasted],
        due,
        repeat: null,
      },
    });
    actor.send({ type: 'allSelected', keys: [dishesId, pastedId] });
    actor.send({ type: 'undoRequested' });

    expect(actor.getSnapshot().context).toMatchObject({
      draft: { steps: [dishes] },
      selectedKeys: [dishesId],
    });

    actor.send({ type: 'redoRequested' });

    expect(actor.getSnapshot().context.draft.steps).toEqual([dishes, pasted]);
  });

  it('undoes and redoes a delete of selected steps', async () => {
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
    const due = { date: '', time: '', isOptional: false };
    const { actor } = await startReadyEditor({ task });

    actor.send({ type: 'selectStarted' });
    actor.send({
      type: 'stepsDeleted',
      draft: {
        title: 'Clean kitchen',
        status: 'ready' as const,
        priority: 'none' as const,
        categoryId: null,
        tagIds: [],
        notes: '',
        groups: [],
        steps: [floor],
        due,
        repeat: null,
      },
    });
    actor.send({ type: 'undoRequested' });

    expect(actor.getSnapshot().context.draft.steps).toEqual([dishes, floor]);

    actor.send({ type: 'redoRequested' });

    expect(actor.getSnapshot().context.draft.steps).toEqual([floor]);
  });
});
