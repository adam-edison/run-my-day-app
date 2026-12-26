import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { startReadyEditor } from '../_fixtures/task-editor/ready-task-editor';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('inserting a step in the task editor machine', () => {
  it('refuses other step edits and selecting while inserting, and leaves without a change', async () => {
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
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Dishes',
          estimateSeconds: 600,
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
    const draft = {
      title: 'Clean kitchen',
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      groups: [],
      steps: [],
      due: { date: '', time: '', isOptional: false },
      repeat: null,
    };
    const { actor, taskApi } = await startReadyEditor({ task });

    actor.send({ type: 'insertStarted' });

    expect(actor.getSnapshot().matches({ open: { steps: 'inserting' } })).toBe(true);
    expect(actor.getSnapshot().can({ type: 'stepsChanged', draft, timing: 'tapped' })).toBe(false);
    expect(actor.getSnapshot().can({ type: 'selectStarted' })).toBe(false);
    expect(actor.getSnapshot().can({ type: 'dragStarted' })).toBe(false);

    actor.send({ type: 'insertEnded' });
    await vi.advanceTimersByTimeAsync(1000);

    expect(actor.getSnapshot().matches({ open: { steps: 'editing' } })).toBe(true);
    expect(taskApi.saveTask).not.toHaveBeenCalled();
  });

  it('saves a step added after inserting ends, and undoes it in one step', async () => {
    const dishesId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const floorId = '8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60';
    const newId = '9b3e4f5a-6d7c-4e8f-a0b1-2c3d4e5f6071';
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
          estimateSeconds: 600,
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
          estimateSeconds: 600,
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
      estimateSeconds: 600,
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
      estimateSeconds: 600,
      loopCount: 1,
      waitForDone: false,
      groupId: null,
      status: 'ready' as const,
      timeSpentSeconds: null,
      finishedRounds: 0,
      finishedLoops: 0,
    };
    const inserted = {
      key: newId,
      title: 'Step 2',
      estimateSeconds: 300,
      loopCount: 1,
      waitForDone: false,
      groupId: null,
      status: 'ready' as const,
      timeSpentSeconds: null,
      finishedRounds: 0,
      finishedLoops: 0,
    };
    const { actor, taskApi } = await startReadyEditor({ task });

    actor.send({ type: 'insertStarted' });
    actor.send({ type: 'insertEnded' });
    actor.send({
      type: 'stepsChanged',
      timing: 'tapped',
      draft: {
        title: 'Clean kitchen',
        status: 'ready' as const,
        priority: 'none' as const,
        notes: '',
        groups: [],
        steps: [dishes, inserted, floor],
        due: { date: '', time: '', isOptional: false },
        repeat: null,
      },
    });
    await vi.advanceTimersByTimeAsync(0);

    expect(actor.getSnapshot().matches({ open: { steps: 'editing' } })).toBe(true);
    expect(taskApi.saveTask).toHaveBeenLastCalledWith(
      expect.objectContaining({
        steps: [
          {
            id: dishesId,
            title: 'Dishes',
            estimateSeconds: 600,
            loopCount: 1,
            waitForDone: false,
            groupId: null,
          },
          {
            id: newId,
            title: 'Step 2',
            estimateSeconds: 300,
            loopCount: 1,
            waitForDone: false,
            groupId: null,
          },
          {
            id: floorId,
            title: 'Floor',
            estimateSeconds: 600,
            loopCount: 1,
            waitForDone: false,
            groupId: null,
          },
        ],
      }),
      expect.any(AbortSignal)
    );

    actor.send({ type: 'undoRequested' });
    expect(actor.getSnapshot().context.draft.steps).toEqual([dishes, floor]);

    actor.send({ type: 'redoRequested' });
    expect(actor.getSnapshot().context.draft.steps).toEqual([dishes, inserted, floor]);
  });
});
