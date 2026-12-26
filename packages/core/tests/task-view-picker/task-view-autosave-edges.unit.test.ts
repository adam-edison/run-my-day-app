import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  isTaskViewSavePending,
  type TaskViewApiInterface,
  toPendingTaskViewSave,
  toTaskViewSaveStatus,
} from '../../src/task-view-picker/task-view-picker';
import { startTaskViewPicker } from '../_fixtures/task-view/started-task-view-picker';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('saving a chosen task view on its own, at the edges', () => {
  it('saves a sort added to "Replies" while the views reload', async () => {
    const replies = {
      id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Replies',
      manualOrder: [],
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [],
    };
    const saved = {
      ...replies,
      sorts: [{ property: 'due' as const, direction: 'ascending' as const }],
    };
    const updateTaskView = vi
      .fn<TaskViewApiInterface['updateTaskView']>()
      .mockResolvedValue({ type: 'saved', view: saved });
    const actor = await startTaskViewPicker({ taskViews: [replies], updateTaskView });

    actor.send({ type: 'viewChosen', id: replies.id });
    actor.send({ type: 'refreshed' });
    actor.send({ type: 'sortsEdited', edit: { type: 'sortAdded', property: 'due' } });
    await vi.advanceTimersByTimeAsync(0);

    expect(updateTaskView).toHaveBeenCalledWith(
      {
        id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
        filter: { type: 'group', match: 'all', conditions: [] },
        sorts: [{ property: 'due', direction: 'ascending' }],
      },
      expect.any(AbortSignal)
    );
    expect(toTaskViewSaveStatus(actor.getSnapshot())).toBe('saved');
  });

  it('shows "Bills" as saved after leaving "Replies" with a filter that has no value', async () => {
    const replies = {
      id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Replies',
      manualOrder: [],
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [],
    };
    const bills = { ...replies, id: '1c7b6d2f-3a4e-4f6b-9c8d-0e1f2a3b4c5d', name: 'Bills' };
    const updateTaskView = vi.fn<TaskViewApiInterface['updateTaskView']>();
    const actor = await startTaskViewPicker({ taskViews: [replies, bills], updateTaskView });

    actor.send({ type: 'viewChosen', id: replies.id });
    actor.send({ type: 'filterEdited', edit: { type: 'conditionAdded', groupPath: [] } });
    const unfinished = toTaskViewSaveStatus(actor.getSnapshot());
    actor.send({ type: 'viewChosen', id: bills.id });

    expect(unfinished).toBe('invalid');
    expect(toTaskViewSaveStatus(actor.getSnapshot())).toBe('saved');
    expect(updateTaskView).not.toHaveBeenCalled();
  });

  it('creates "Errands" from All tasks while the edit to "Replies" is still saving', async () => {
    const replies = {
      id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Replies',
      manualOrder: [],
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [],
    };
    const errands = { ...replies, id: '2d8c7e3a-4b5f-4a7c-8d9e-1f2a3b4c5d6e', name: 'Errands' };
    const createTaskView = vi
      .fn<TaskViewApiInterface['createTaskView']>()
      .mockResolvedValue(errands);
    const updateTaskView = vi
      .fn<TaskViewApiInterface['updateTaskView']>()
      .mockReturnValue(new Promise(() => {}));
    const actor = await startTaskViewPicker({
      taskViews: [replies],
      createTaskView,
      updateTaskView,
    });

    actor.send({ type: 'viewChosen', id: replies.id });
    actor.send({ type: 'sortsEdited', edit: { type: 'sortAdded', property: 'due' } });
    actor.send({ type: 'viewChosen', id: null });
    actor.send({ type: 'sortsEdited', edit: { type: 'sortAdded', property: 'title' } });
    actor.send({ type: 'saveOpened' });
    actor.send({ type: 'saveNameChanged', name: 'Errands' });
    actor.send({ type: 'saveRequested' });
    await vi.advanceTimersByTimeAsync(0);

    expect(createTaskView).toHaveBeenCalledWith(
      {
        name: 'Errands',
        filter: { type: 'group', match: 'all', conditions: [] },
        sorts: [{ property: 'title', direction: 'ascending' }],
        manualOrder: [],
      },
      expect.any(AbortSignal)
    );
    expect(actor.getSnapshot().context.chosenViewId).toBe(errands.id);
  });

  it('says that the server refused the saved sort of "Replies" until the next change is saved', async () => {
    const replies = {
      id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Replies',
      manualOrder: [],
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [{ property: 'due' as const, direction: 'ascending' as const }],
    };
    const updateTaskView = vi
      .fn<TaskViewApiInterface['updateTaskView']>()
      .mockResolvedValue({ type: 'saved', view: { ...replies, sorts: [] } });
    const actor = await startTaskViewPicker({ taskViews: [replies], updateTaskView });

    actor.send({ type: 'viewChosen', id: replies.id });
    actor.send({ type: 'saveRefused' });
    const refused = toTaskViewSaveStatus(actor.getSnapshot());
    actor.send({ type: 'sortsEdited', edit: { type: 'sortRemoved', index: 0 } });
    await vi.advanceTimersByTimeAsync(1000);

    expect(refused).toBe('refused');
    expect(toTaskViewSaveStatus(actor.getSnapshot())).toBe('saved');
  });

  it('saves the sort added to "Replies" at once when the page is hidden during the pause', async () => {
    const replies = {
      id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Replies',
      manualOrder: [],
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [],
    };
    const sorts = [{ property: 'due' as const, direction: 'ascending' as const }];
    const updateTaskView = vi
      .fn<TaskViewApiInterface['updateTaskView']>()
      .mockResolvedValue({ type: 'saved', view: { ...replies, sorts } });
    const actor = await startTaskViewPicker({ taskViews: [replies], updateTaskView });

    actor.send({ type: 'viewChosen', id: replies.id });
    actor.send({ type: 'sortsEdited', edit: { type: 'sortAdded', property: 'due' } });
    actor.send({ type: 'pageHidden' });
    await vi.advanceTimersByTimeAsync(0);

    expect(updateTaskView).toHaveBeenCalledWith(
      { id: replies.id, filter: replies.filter, sorts },
      expect.any(AbortSignal)
    );
    expect(actor.getSnapshot().context.taskViews).toEqual([{ ...replies, sorts }]);
  });

  it('hands over the unsaved sort on "Replies" when the screen closes during the pause', async () => {
    const replies = {
      id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Replies',
      manualOrder: [],
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [],
    };
    const actor = await startTaskViewPicker({ taskViews: [replies] });

    actor.send({ type: 'viewChosen', id: replies.id });
    const settled = actor.getSnapshot();
    actor.send({ type: 'sortsEdited', edit: { type: 'sortAdded', property: 'due' } });
    const waiting = actor.getSnapshot();

    expect(toPendingTaskViewSave(settled.context, isTaskViewSavePending(settled))).toEqual([]);
    expect(toPendingTaskViewSave(waiting.context, isTaskViewSavePending(waiting))).toEqual([
      {
        id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
        filter: { type: 'group', match: 'all', conditions: [] },
        sorts: [{ property: 'due', direction: 'ascending' }],
      },
    ]);
  });

  it('chooses "Replies" again and saves its kept sort after a reload', async () => {
    const replies = {
      id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Replies',
      manualOrder: [],
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [],
    };
    const sorts = [{ property: 'due' as const, direction: 'ascending' as const }];
    const updateTaskView = vi
      .fn<TaskViewApiInterface['updateTaskView']>()
      .mockResolvedValue({ type: 'saved', view: { ...replies, sorts } });
    const actor = await startTaskViewPicker({ taskViews: [replies], updateTaskView });
    const draft = { filter: replies.filter, sorts };

    actor.send({ type: 'editRestored', edit: { viewId: replies.id, draft, saveName: '' } });
    await vi.advanceTimersByTimeAsync(1000);

    expect(actor.getSnapshot().context.chosenViewId).toBe(replies.id);
    expect(updateTaskView).toHaveBeenCalledWith(
      { id: replies.id, ...draft },
      expect.any(AbortSignal)
    );
    expect(toTaskViewSaveStatus(actor.getSnapshot())).toBe('saved');
  });
});
