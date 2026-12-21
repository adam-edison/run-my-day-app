import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { TaskEditorApiInterface } from '../../src/task-editor/task-editor';
import { startReadyEditor } from '../_fixtures/task-editor/ready-task-editor';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a step already done elsewhere in the task editor machine', () => {
  it('shows the step done with the time spent from elsewhere, records the refusal, and adds nothing to undo', async () => {
    const dishesId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const countersId = '8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60';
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
          id: countersId,
          title: 'Counters',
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
    const doneElsewhere = {
      ...task,
      status: 'started' as const,
      steps: [
        {
          id: dishesId,
          title: 'Dishes',
          estimateSeconds: 600,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'done' as const,
          timeSpentSeconds: 1200,
          finishedRounds: 0,
          finishedLoops: 0,
        },
        task.steps[1],
      ],
    };
    const markStepDone = vi
      .fn<TaskEditorApiInterface['markStepDone']>()
      .mockResolvedValue({ type: 'rejected', rejection: 'alreadyDone' });
    const { actor, taskApi } = await startReadyEditor({ task, markStepDone });
    taskApi.getTask.mockResolvedValue({ type: 'loaded', task: doneElsewhere });

    actor.send({ type: 'stepDoneConfirmed', stepId: dishesId, timeSpentSeconds: 720 });
    await vi.advanceTimersByTimeAsync(0);
    const { context } = actor.getSnapshot();

    expect(context.rejection).toBe('alreadyDone');
    expect(context.draft.steps.map(step => step.status)).toEqual(['done', 'ready']);
    expect(context.savedProgress.steps[0]).toEqual({
      id: dishesId,
      status: 'done',
      timeSpentSeconds: 1200,
      finishedRounds: 0,
      finishedLoops: 0,
    });
    expect(context.undoEntries).toEqual([]);
  });

  it('drops the redone step from undo when Redo finds it already done elsewhere, so Undo cannot reverse the other done', async () => {
    const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      title: 'Buy stamps',
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      groups: [],
      due: null,
      repeat: null,
      steps: [
        {
          id: stepId,
          title: 'Buy stamps',
          estimateSeconds: 1200,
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
    const doneTask = {
      ...task,
      status: 'done' as const,
      steps: [
        {
          id: stepId,
          title: 'Buy stamps',
          estimateSeconds: 1200,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'done' as const,
          timeSpentSeconds: 2100,
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
    };
    const doneElsewhere = {
      ...doneTask,
      steps: [
        {
          id: stepId,
          title: 'Buy stamps',
          estimateSeconds: 1200,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'done' as const,
          timeSpentSeconds: 600,
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
    };
    const markStepDone = vi
      .fn<TaskEditorApiInterface['markStepDone']>()
      .mockResolvedValueOnce({ type: 'markedDone', task: doneTask })
      .mockResolvedValueOnce({ type: 'rejected', rejection: 'alreadyDone' });
    const restoreProgress = vi
      .fn<TaskEditorApiInterface['restoreProgress']>()
      .mockResolvedValue({ type: 'restored', task });
    const { actor, taskApi } = await startReadyEditor({ task, markStepDone, restoreProgress });

    actor.send({ type: 'stepDoneConfirmed', stepId, timeSpentSeconds: 2100 });
    await vi.advanceTimersByTimeAsync(0);
    actor.send({ type: 'undoRequested' });
    await vi.advanceTimersByTimeAsync(0);
    taskApi.getTask.mockResolvedValue({ type: 'loaded', task: doneElsewhere });
    actor.send({ type: 'redoRequested' });
    await vi.advanceTimersByTimeAsync(0);
    const { context } = actor.getSnapshot();

    expect(context.rejection).toBe('alreadyDone');
    expect(context.draft.status).toBe('done');
    expect(context.savedProgress.steps[0]?.timeSpentSeconds).toBe(600);
    expect(context.undoEntries).toEqual([]);
    expect(context.redoEntries).toEqual([]);
  });
});
