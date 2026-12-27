import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { hasUndo } from '../../src/task-menu/task-menu';
import { toCleanKitchen } from '../_fixtures/task/task-completion';
import { startMenu } from '../_fixtures/task-menu/started-menu';

const changeId = 'c0a80121-7ac0-4b1c-8d2e-3f4a5b6c7d8e';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('task menu machine', () => {
  it('saves a chosen date with its own change id, closes, and shows a message for 6 seconds', async () => {
    const due = { date: '2026-12-17', time: null, isOptional: false };
    const task = toCleanKitchen({ due: { ...due, date: '2026-12-16' } });
    const { actor, taskApi, refreshTasks } = startMenu(changeId);
    taskApi.saveTask.mockResolvedValue({
      type: 'saved',
      savedTask: { task: { ...task, due }, editEventId: null },
    });

    actor.send({ type: 'opened', task });
    expect(actor.getSnapshot().matches({ menu: 'open' })).toBe(true);
    actor.send({ type: 'changeChosen', change: { type: 'save', fields: { due } } });
    await vi.advanceTimersByTimeAsync(0);

    expect(taskApi.saveTask).toHaveBeenCalledExactlyOnceWith(
      { id: task.id, due, editEventId: null, changeId },
      expect.any(AbortSignal)
    );
    expect(actor.getSnapshot().matches({ menu: 'closed' })).toBe(true);
    expect(actor.getSnapshot().context.notice).toEqual({ type: 'dueMoved', due });
    expect(refreshTasks).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(5999);
    expect(actor.getSnapshot().context.notice).not.toBeNull();
    await vi.advanceTimersByTimeAsync(1);
    expect(actor.getSnapshot().context.notice).toBeNull();
  });

  it('undoes the change that it made, and refreshes the list again', async () => {
    const task = toCleanKitchen();
    const { actor, taskApi, refreshTasks } = startMenu(changeId);
    taskApi.saveTask.mockResolvedValue({
      type: 'saved',
      savedTask: { task: { ...task, status: 'archived' }, editEventId: null },
    });
    taskApi.undoCompletion.mockResolvedValue({ type: 'restored', task });

    actor.send({ type: 'opened', task });
    actor.send({ type: 'changeChosen', change: { type: 'save', fields: { status: 'archived' } } });
    await vi.advanceTimersByTimeAsync(0);
    expect(actor.getSnapshot().context.notice?.type).toBe('archived');
    actor.send({ type: 'undoPressed' });
    await vi.advanceTimersByTimeAsync(0);

    expect(taskApi.undoCompletion).toHaveBeenCalledExactlyOnceWith(
      {
        id: task.id,
        completionId: changeId,
        completion: {
          before: expect.objectContaining({ status: 'ready' }),
          after: expect.objectContaining({ status: 'archived' }),
        },
      },
      expect.any(AbortSignal)
    );
    expect(actor.getSnapshot().context.notice).toBeNull();
    expect(refreshTasks).toHaveBeenCalledTimes(2);
  });

  it('shows a refusal, and shows a failure when the change cannot be made', async () => {
    const task = toCleanKitchen();
    const { actor, taskApi } = startMenu(changeId);
    taskApi.moveToNextDate.mockResolvedValueOnce({ type: 'rejected', rejection: 'taskLocked' });
    taskApi.moveToNextDate.mockRejectedValueOnce(new Error('The device copy is closed'));

    actor.send({ type: 'opened', task });
    actor.send({ type: 'changeChosen', change: { type: 'nextDate' } });
    await vi.advanceTimersByTimeAsync(0);
    expect(actor.getSnapshot().context.notice).toEqual({
      type: 'refused',
      rejection: 'taskLocked',
    });

    actor.send({ type: 'opened', task });
    actor.send({ type: 'changeChosen', change: { type: 'nextDate' } });
    await vi.advanceTimersByTimeAsync(0);
    expect(actor.getSnapshot().context.notice).toEqual({ type: 'failed' });
  });

  it('closes with no change, and does not open for an archived task', () => {
    const task = toCleanKitchen();
    const { actor, taskApi } = startMenu(changeId);

    actor.send({ type: 'opened', task });
    actor.send({ type: 'closed' });
    actor.send({ type: 'opened', task: { ...task, status: 'archived' } });

    expect(actor.getSnapshot().matches({ menu: 'closed' })).toBe(true);
    expect(taskApi.saveTask).not.toHaveBeenCalled();
  });

  it('offers no undo when the task already had the chosen date', async () => {
    const due = { date: '2026-12-16', time: null, isOptional: false };
    const task = toCleanKitchen({ due });
    const { actor, taskApi } = startMenu(changeId);
    taskApi.saveTask.mockResolvedValue({
      type: 'saved',
      savedTask: { task, editEventId: null },
    });

    actor.send({ type: 'opened', task });
    actor.send({ type: 'changeChosen', change: { type: 'save', fields: { due } } });
    await vi.advanceTimersByTimeAsync(0);

    expect(actor.getSnapshot().context.notice).toEqual({ type: 'dueMoved', due });
    expect(hasUndo(actor.getSnapshot())).toBe(false);
  });
});
