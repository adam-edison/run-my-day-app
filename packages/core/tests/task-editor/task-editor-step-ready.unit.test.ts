import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { TaskEditorApiInterface } from '../../src/task-editor/task-editor';
import {
  checkOff,
  completeWithOpenSteps,
  setReady,
  toCleanKitchen,
} from '../_fixtures/task/task-completion';
import { startReadyEditor } from '../_fixtures/task-editor/ready-task-editor';

const dishesId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e01';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('setting a step to Ready in the task editor machine', () => {
  it('opens the Done task again, undoes that, and redoes it', async () => {
    const dishes = checkOff(toCleanKitchen(), dishesId, 720);
    const { task } = completeWithOpenSteps(dishes.task);
    const reopened = setReady(task, dishesId).task;
    const setStepReady = vi
      .fn<TaskEditorApiInterface['setStepReady']>()
      .mockResolvedValue({ type: 'setReady', task: reopened });
    const undoCompletion = vi
      .fn<TaskEditorApiInterface['undoCompletion']>()
      .mockResolvedValue({ type: 'restored', task });
    const { actor } = await startReadyEditor({ task, setStepReady, undoCompletion });

    actor.send({ type: 'stepReadyChosen', stepId: dishesId });
    await vi.advanceTimersByTimeAsync(0);
    const afterReady = actor.getSnapshot().context.draft;
    actor.send({ type: 'undoRequested' });
    await vi.advanceTimersByTimeAsync(0);
    const afterUndo = actor.getSnapshot().context.draft;
    actor.send({ type: 'redoRequested' });
    await vi.advanceTimersByTimeAsync(0);
    const afterRedo = actor.getSnapshot().context.draft;

    expect(afterReady).toMatchObject({
      status: 'ready',
      steps: [{ status: 'ready' }, { status: 'ready' }],
    });
    expect(afterUndo).toMatchObject({
      status: 'done',
      steps: [{ status: 'done' }, { status: 'ready' }],
    });
    expect(afterRedo).toMatchObject({
      status: 'ready',
      steps: [{ status: 'ready' }, { status: 'ready' }],
    });
    expect(setStepReady.mock.calls.map(([request]) => request)).toEqual([
      { id: task.id, stepId: dishesId, changeId: 'c0a80121-7ac0-4b1c-8d2e-3f4a5b6c7d8e' },
      { id: task.id, stepId: dishesId, changeId: 'c0a80121-7ac0-4b1c-8d2e-3f4a5b6c7d8e' },
    ]);
    expect(undoCompletion.mock.calls[0]?.[0].completion).toMatchObject({
      before: { status: 'done', statusBeforeDone: 'ready' },
      after: { status: 'ready' },
    });
  });

  it('keeps the step done and says that the task was locked elsewhere', async () => {
    const { task } = checkOff(toCleanKitchen(), dishesId, 720);
    const setStepReady = vi
      .fn<TaskEditorApiInterface['setStepReady']>()
      .mockResolvedValue({ type: 'rejected', rejection: 'taskLocked' });
    const { actor } = await startReadyEditor({ task, setStepReady });

    actor.send({ type: 'stepReadyChosen', stepId: dishesId });
    await vi.advanceTimersByTimeAsync(0);

    const { draft, rejection } = actor.getSnapshot().context;
    expect([draft.steps[0]?.status, rejection]).toEqual(['done', 'taskLocked']);
  });

  it('keeps the step done when the change is not confirmed', async () => {
    const { task } = checkOff(toCleanKitchen(), dishesId, 720);
    const setStepReady = vi
      .fn<TaskEditorApiInterface['setStepReady']>()
      .mockRejectedValue(new Error('Request failed'));
    const { actor } = await startReadyEditor({ task, setStepReady });

    actor.send({ type: 'stepReadyChosen', stepId: dishesId });
    await vi.advanceTimersByTimeAsync(0);

    const { draft, unconfirmedChange } = actor.getSnapshot().context;
    expect([draft.steps[0]?.status, unconfirmedChange]).toEqual(['done', 'stepReady']);
  });
});

describe('completing a task with open steps in the task editor machine', () => {
  it('asks to keep the open steps, and asks the same again on Redo', async () => {
    const task = toCleanKitchen();
    const completed = completeWithOpenSteps(task).task;
    const completeTask = vi
      .fn<TaskEditorApiInterface['completeTask']>()
      .mockResolvedValue({ type: 'completed', task: completed });
    const undoCompletion = vi
      .fn<TaskEditorApiInterface['undoCompletion']>()
      .mockResolvedValue({ type: 'restored', task });
    const { actor } = await startReadyEditor({ task, completeTask, undoCompletion });

    actor.send({ type: 'taskCompleteConfirmed', keepsOpenSteps: true });
    await vi.advanceTimersByTimeAsync(0);
    actor.send({ type: 'undoRequested' });
    await vi.advanceTimersByTimeAsync(0);
    actor.send({ type: 'redoRequested' });
    await vi.advanceTimersByTimeAsync(0);

    const { draft } = actor.getSnapshot().context;
    expect(completeTask.mock.calls.map(([request]) => request.keepsOpenSteps)).toEqual([
      true,
      true,
    ]);
    expect([draft.status, ...draft.steps.map(step => step.status)]).toEqual([
      'done',
      'ready',
      'ready',
    ]);
  });
});
