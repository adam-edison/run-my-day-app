import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  isNewViewEdited,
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

describe('a task view deleted on another device', () => {
  it('keeps the unsaved filter Title contains "milk" when its autosave finds "Errands" deleted, and saves it as "Milk run"', async () => {
    const errands = {
      id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Errands',
      manualOrder: [],
      limit: null,
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [],
    };
    const milk = {
      type: 'group' as const,
      match: 'all' as const,
      conditions: [
        {
          type: 'condition' as const,
          property: 'title' as const,
          operator: 'contains' as const,
          value: 'milk',
        },
      ],
    };
    const milkRun = {
      ...errands,
      id: '2d8c7e3a-4f5b-4a7c-8d9e-1f2a3b4c5d6e',
      name: 'Milk run',
      filter: milk,
    };
    const createTaskView = vi
      .fn<TaskViewApiInterface['createTaskView']>()
      .mockResolvedValue(milkRun);
    const updateTaskView = vi
      .fn<TaskViewApiInterface['updateTaskView']>()
      .mockResolvedValue({ type: 'missing' });
    const actor = await startTaskViewPicker({
      taskViews: [errands],
      createTaskView,
      updateTaskView,
    });

    actor.send({ type: 'viewChosen', id: errands.id });
    actor.send({ type: 'filterEdited', edit: { type: 'conditionAdded', groupPath: [] } });
    actor.send({
      type: 'filterEdited',
      edit: {
        type: 'conditionChanged',
        place: { groupPath: [], index: 0 },
        change: { type: 'value', value: 'milk' },
      },
    });
    await vi.advanceTimersByTimeAsync(1000);
    const afterReload = actor.getSnapshot().context;
    actor.send({ type: 'saveNameChanged', name: 'Milk run' });
    actor.send({ type: 'saveRequested' });
    await vi.advanceTimersByTimeAsync(0);

    expect(afterReload.chosenViewId).toBeNull();
    expect(afterReload.isDeletedElsewhere).toBe(true);
    expect(toDraftQuery(afterReload)).toEqual({ filter: milk, sorts: [], limit: null });
    expect(isNewViewEdited(afterReload)).toBe(true);
    expect(createTaskView).toHaveBeenCalledWith(
      { name: 'Milk run', filter: milk, sorts: [], manualOrder: [], limit: null },
      expect.any(AbortSignal)
    );
    const { context } = actor.getSnapshot();
    expect(context.chosenViewId).toBe('2d8c7e3a-4f5b-4a7c-8d9e-1f2a3b4c5d6e');
    expect(context.isDeletedElsewhere).toBe(false);
  });

  it('keeps the unfinished filter "Title contains" when a reload finds the open "Errands" gone', async () => {
    const errands = {
      id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Errands',
      manualOrder: [],
      limit: null,
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [],
    };
    const listTaskViews = vi
      .fn<TaskViewApiInterface['listTaskViews']>()
      .mockResolvedValueOnce([errands])
      .mockResolvedValue([]);
    const actor = await startTaskViewPicker({ listTaskViews });

    actor.send({ type: 'viewChosen', id: errands.id });
    actor.send({ type: 'filterEdited', edit: { type: 'conditionAdded', groupPath: [] } });
    actor.send({ type: 'refreshed' });
    await vi.advanceTimersByTimeAsync(0);

    const { context } = actor.getSnapshot();
    expect(context.taskViews).toEqual([]);
    expect(context.chosenViewId).toBeNull();
    expect(context.isDeletedElsewhere).toBe(true);
    expect(toDraftQuery(context).filter.conditions).toEqual([
      { type: 'condition', property: 'title', operator: 'contains', value: '' },
    ]);
  });

  it('keeps the saved sort by title made after "Errands" was opened when a reload finds it gone', async () => {
    const errands = {
      id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Errands',
      manualOrder: [],
      limit: null,
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [],
    };
    const byTitle = [{ property: 'title' as const, direction: 'ascending' as const }];
    const listTaskViews = vi
      .fn<TaskViewApiInterface['listTaskViews']>()
      .mockResolvedValueOnce([errands])
      .mockResolvedValue([]);
    const updateTaskView = vi
      .fn<TaskViewApiInterface['updateTaskView']>()
      .mockResolvedValue({ type: 'saved', view: { ...errands, sorts: byTitle } });
    const actor = await startTaskViewPicker({ listTaskViews, updateTaskView });

    actor.send({ type: 'viewChosen', id: errands.id });
    actor.send({ type: 'sortsEdited', edit: { type: 'sortAdded', property: 'title' } });
    await vi.advanceTimersByTimeAsync(1000);
    actor.send({ type: 'refreshed' });
    await vi.advanceTimersByTimeAsync(0);

    const { context } = actor.getSnapshot();
    expect(updateTaskView).toHaveBeenCalledTimes(1);
    expect(context.isDeletedElsewhere).toBe(true);
    expect(toDraftQuery(context).sorts).toEqual(byTitle);
  });

  it('shows every task when a reload finds the open "Errands" gone with no change since it was opened', async () => {
    const errands = {
      id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Errands',
      manualOrder: [],
      limit: null,
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [{ property: 'due' as const, direction: 'ascending' as const }],
    };
    const listTaskViews = vi
      .fn<TaskViewApiInterface['listTaskViews']>()
      .mockResolvedValueOnce([errands])
      .mockResolvedValue([]);
    const actor = await startTaskViewPicker({ listTaskViews });

    actor.send({ type: 'viewChosen', id: errands.id });
    actor.send({ type: 'refreshed' });
    await vi.advanceTimersByTimeAsync(0);

    const { context } = actor.getSnapshot();
    expect(context.chosenViewId).toBeNull();
    expect(context.isDeletedElsewhere).toBe(true);
    expect(isNewViewEdited(context)).toBe(false);
  });

  it('keeps the rename dialog open with "Shopping" and shows every task when renaming the open "Errands" finds it deleted', async () => {
    const errands = {
      id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Errands',
      manualOrder: [],
      limit: null,
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [],
    };
    const renameTaskView = vi
      .fn<TaskViewApiInterface['renameTaskView']>()
      .mockResolvedValue({ type: 'missing' });
    const actor = await startTaskViewPicker({ taskViews: [errands], renameTaskView });

    actor.send({ type: 'viewChosen', id: errands.id });
    actor.send({ type: 'renameOpened', id: errands.id });
    actor.send({ type: 'renameNameChanged', name: 'Shopping' });
    actor.send({ type: 'renameRequested' });
    await vi.advanceTimersByTimeAsync(0);

    const { context } = actor.getSnapshot();
    expect(context.renamingViewId).toBe('0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c');
    expect(context.renameName).toBe('Shopping');
    expect(context.isRenamedViewMissing).toBe(true);
    expect(context.taskViews).toEqual([]);
    expect(context.chosenViewId).toBeNull();
    expect(context.isDeletedElsewhere).toBe(true);
  });
});
