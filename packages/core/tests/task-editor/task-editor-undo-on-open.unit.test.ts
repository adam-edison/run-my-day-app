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

describe('undo when the task editor opens', () => {
  it('starts each opening of the editor with nothing to undo', async () => {
    const dishesId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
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
    const steps = [
      {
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
      },
    ];
    const due = { date: '', time: '', isOptional: false };
    const { actor, taskApi } = await startReadyEditor({ task });

    actor.send({
      type: 'titleChanged',
      draft: {
        title: 'Clean the kitchen',
        status: 'ready' as const,
        priority: 'none' as const,
        categoryId: null,
        tagIds: [],
        notes: '',
        groups: [],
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
        { copySteps: vi.fn(), createId: vi.fn() },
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
