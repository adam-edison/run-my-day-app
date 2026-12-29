import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  type TaskViewApiInterface,
  toDraftQuery,
} from '../../src/task-view-picker/task-view-picker';
import { startTaskViewPicker } from '../_fixtures/task-view/started-task-view-picker';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('deleting a task view', () => {
  it('deletes the open "Errands" with an unsaved sort, drops the sort, and shows every task', async () => {
    const errands = {
      id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Errands',
      manualOrder: [],
      limit: null,
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [],
    };
    const updateTaskView = vi.fn<TaskViewApiInterface['updateTaskView']>();
    const deleteTaskView = vi.fn<TaskViewApiInterface['deleteTaskView']>().mockResolvedValue();
    const actor = await startTaskViewPicker({
      taskViews: [errands],
      updateTaskView,
      deleteTaskView,
    });

    actor.send({ type: 'viewChosen', id: errands.id });
    actor.send({ type: 'sortsEdited', edit: { type: 'sortAdded', property: 'due' } });
    actor.send({ type: 'deleteOpened', id: errands.id });
    actor.send({ type: 'deleteConfirmed' });
    await vi.advanceTimersByTimeAsync(5000);

    expect(deleteTaskView).toHaveBeenCalledWith(
      { id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c' },
      expect.any(AbortSignal)
    );
    expect(updateTaskView).not.toHaveBeenCalled();
    const snapshot = actor.getSnapshot();
    expect(snapshot.context.taskViews).toEqual([]);
    expect(snapshot.context.chosenViewId).toBeNull();
    expect(snapshot.context.deletingViewId).toBeNull();
    expect(toDraftQuery(snapshot.context)).toEqual({
      filter: { type: 'group', match: 'all', conditions: [] },
      sorts: [],
      limit: null,
    });
    expect(snapshot.value).toEqual({
      ready: { create: 'idle', autosave: 'saved', rename: 'idle', delete: 'idle', order: 'saved' },
    });
  });

  it('deletes "Reading" while "Errands" is open, and keeps "Errands" open', async () => {
    const errands = {
      id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Errands',
      manualOrder: [],
      limit: null,
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [],
    };
    const reading = { ...errands, id: '1c7b6d2f-3e4a-4f6b-9c8d-0e1f2a3b4c5d', name: 'Reading' };
    const deleteTaskView = vi.fn<TaskViewApiInterface['deleteTaskView']>().mockResolvedValue();
    const actor = await startTaskViewPicker({ taskViews: [errands, reading], deleteTaskView });

    actor.send({ type: 'viewChosen', id: errands.id });
    actor.send({ type: 'deleteOpened', id: reading.id });
    actor.send({ type: 'deleteConfirmed' });
    await vi.advanceTimersByTimeAsync(0);

    const { context } = actor.getSnapshot();
    expect(context.taskViews.map(view => view.name)).toEqual(['Errands']);
    expect(context.chosenViewId).toBe('0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c');
  });

  it('saves the unsaved sort of "Errands" after its deletion fails, and keeps the dialog open', async () => {
    const errands = {
      id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Errands',
      manualOrder: [],
      limit: null,
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [],
    };
    const sorts = [{ property: 'due' as const, direction: 'ascending' as const }];
    const updateTaskView = vi
      .fn<TaskViewApiInterface['updateTaskView']>()
      .mockResolvedValue({ type: 'saved', view: { ...errands, sorts } });
    const deleteTaskView = vi
      .fn<TaskViewApiInterface['deleteTaskView']>()
      .mockRejectedValue(new Error('The device could not save'));
    const actor = await startTaskViewPicker({
      taskViews: [errands],
      updateTaskView,
      deleteTaskView,
    });

    actor.send({ type: 'viewChosen', id: errands.id });
    actor.send({ type: 'sortsEdited', edit: { type: 'sortAdded', property: 'due' } });
    actor.send({ type: 'deleteOpened', id: errands.id });
    actor.send({ type: 'deleteConfirmed' });
    await vi.advanceTimersByTimeAsync(0);
    const failed = actor.getSnapshot().context;
    await vi.advanceTimersByTimeAsync(1000);

    expect(failed.hasDeleteFailed).toBe(true);
    expect(failed.deletingViewId).toBe('0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c');
    expect(updateTaskView).toHaveBeenCalledWith(
      { id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c', filter: errands.filter, sorts, limit: null },
      expect.any(AbortSignal)
    );
    expect(actor.getSnapshot().context.taskViews).toEqual([{ ...errands, sorts }]);
  });
});
