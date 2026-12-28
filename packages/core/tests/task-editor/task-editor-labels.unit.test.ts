import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { startReadyEditor } from '../_fixtures/task-editor/ready-task-editor';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

const homeId = 'a1b2c3d4-0000-4000-8000-000000000003';
const gardenId = 'a1b2c3d4-0000-4000-8000-000000000004';
const callsId = 'a1b2c3d4-0000-4000-8000-000000000005';

describe('category and tags in the task editor machine', () => {
  it('saves a category and a tag at once, and undoes each one while the tag Calls stays', async () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      title: 'Water plants',
      status: 'ready' as const,
      priority: 'none' as const,
      categoryId: null,
      tagIds: [callsId],
      notes: '',
      groups: [],
      due: null,
      repeat: null,
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Water plants',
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
    const { actor, taskApi } = await startReadyEditor({ task });
    const { draft } = actor.getSnapshot().context;

    actor.send({ type: 'labelsChanged', draft: { ...draft, categoryId: homeId } });
    await vi.advanceTimersByTimeAsync(0);
    actor.send({
      type: 'labelsChanged',
      draft: { ...draft, categoryId: homeId, tagIds: [gardenId, callsId] },
    });
    await vi.advanceTimersByTimeAsync(0);

    const saves = vi.mocked(taskApi.saveTask).mock.calls.map(([request]) => request);
    expect(saves[0]?.categoryId).toBe(homeId);
    expect(saves[1]?.tagChanges).toEqual({ addedIds: [gardenId], removedIds: [] });

    actor.send({ type: 'undoRequested' });
    await vi.advanceTimersByTimeAsync(0);

    expect(actor.getSnapshot().context.draft.tagIds).toEqual([callsId]);
    expect(actor.getSnapshot().context.draft.categoryId).toBe(homeId);

    actor.send({ type: 'undoRequested' });
    await vi.advanceTimersByTimeAsync(0);

    expect(actor.getSnapshot().context.draft.tagIds).toEqual([callsId]);
    expect(actor.getSnapshot().context.draft.categoryId).toBeNull();
  });
});
