import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  type TaskViewApiInterface,
  toDraftQuery,
  toKeptTaskViewEdit,
} from '../../src/task-view-picker/task-view-picker';
import { startTaskViewPicker } from '../_fixtures/task-view/started-task-view-picker';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('renaming a task view', () => {
  it('renames "Reading" to " Books " as "Books" and keeps "Errands" open', async () => {
    const errands = {
      id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Errands',
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [],
    };
    const reading = {
      ...errands,
      id: '1c7b6d2f-3e4a-4f6b-9c8d-0e1f2a3b4c5d',
      name: 'Reading',
      sorts: [{ property: 'title' as const, direction: 'ascending' as const }],
    };
    const renameTaskView = vi
      .fn<TaskViewApiInterface['renameTaskView']>()
      .mockResolvedValue({ type: 'saved', view: { ...reading, name: 'Books' } });
    const actor = await startTaskViewPicker({ taskViews: [errands, reading], renameTaskView });

    actor.send({ type: 'viewChosen', id: errands.id });
    actor.send({ type: 'renameOpened', id: reading.id });
    const opened = actor.getSnapshot().context.renameName;
    actor.send({ type: 'renameNameChanged', name: ' Books ' });
    actor.send({ type: 'renameRequested' });
    await vi.advanceTimersByTimeAsync(0);

    expect(opened).toBe('Reading');
    expect(renameTaskView).toHaveBeenCalledWith(
      { id: '1c7b6d2f-3e4a-4f6b-9c8d-0e1f2a3b4c5d', name: ' Books ' },
      expect.any(AbortSignal)
    );
    const { context } = actor.getSnapshot();
    expect(context.taskViews.map(view => view.name)).toEqual(['Errands', 'Books']);
    expect(context.taskViews[1]?.sorts).toEqual([{ property: 'title', direction: 'ascending' }]);
    expect(context.chosenViewId).toBe('0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c');
    expect(context.renamingViewId).toBeNull();
  });

  it('renames "Books" to "Errands", the name of another view, so two views are named "Errands"', async () => {
    const errands = {
      id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Errands',
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [],
    };
    const books = { ...errands, id: '1c7b6d2f-3e4a-4f6b-9c8d-0e1f2a3b4c5d', name: 'Books' };
    const renameTaskView = vi
      .fn<TaskViewApiInterface['renameTaskView']>()
      .mockResolvedValue({ type: 'saved', view: { ...books, name: 'Errands' } });
    const actor = await startTaskViewPicker({ taskViews: [errands, books], renameTaskView });

    actor.send({ type: 'renameOpened', id: books.id });
    actor.send({ type: 'renameNameChanged', name: 'Errands' });
    actor.send({ type: 'renameRequested' });
    await vi.advanceTimersByTimeAsync(0);

    const names = actor.getSnapshot().context.taskViews.map(view => view.name);
    expect(names).toEqual(['Errands', 'Errands']);
  });

  it('refuses to rename "Books" to only spaces without calling the server, and it stays "Books"', async () => {
    const books = {
      id: '1c7b6d2f-3e4a-4f6b-9c8d-0e1f2a3b4c5d',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Books',
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [],
    };
    const renameTaskView = vi.fn<TaskViewApiInterface['renameTaskView']>();
    const actor = await startTaskViewPicker({ taskViews: [books], renameTaskView });

    actor.send({ type: 'renameOpened', id: books.id });
    actor.send({ type: 'renameNameChanged', name: '   ' });
    actor.send({ type: 'renameRequested' });

    const { context } = actor.getSnapshot();
    expect(context.renameProblem).toBe('Enter a name.');
    expect(context.renamingViewId).toBe('1c7b6d2f-3e4a-4f6b-9c8d-0e1f2a3b4c5d');
    expect(context.taskViews[0]?.name).toBe('Books');
    expect(renameTaskView).not.toHaveBeenCalled();
  });

  it('keeps "Novels" typed in the rename dialog of "Books" through an expired session', async () => {
    const books = {
      id: '1c7b6d2f-3e4a-4f6b-9c8d-0e1f2a3b4c5d',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Books',
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [],
    };
    const before = await startTaskViewPicker({ taskViews: [books] });
    before.send({ type: 'renameOpened', id: books.id });
    before.send({ type: 'renameNameChanged', name: 'Novels' });
    const [kept] = toKeptTaskViewEdit(before.getSnapshot().context);
    const after = await startTaskViewPicker({ taskViews: [books] });

    if (kept !== undefined) {
      after.send({ type: 'editRestored', edit: kept });
    }

    expect(kept).toEqual({
      viewId: null,
      draft: null,
      saveName: '',
      renaming: { viewId: '1c7b6d2f-3e4a-4f6b-9c8d-0e1f2a3b4c5d', name: 'Novels' },
    });
    const { context } = after.getSnapshot();
    expect(context.renamingViewId).toBe('1c7b6d2f-3e4a-4f6b-9c8d-0e1f2a3b4c5d');
    expect(context.renameName).toBe('Novels');
  });

  it('keeps the rename dialog open with "Novels" typed when the server does not answer', async () => {
    const books = {
      id: '1c7b6d2f-3e4a-4f6b-9c8d-0e1f2a3b4c5d',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Books',
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [],
    };
    const renameTaskView = vi
      .fn<TaskViewApiInterface['renameTaskView']>()
      .mockRejectedValue(new Error('The server did not answer'));
    const actor = await startTaskViewPicker({ taskViews: [books], renameTaskView });

    actor.send({ type: 'renameOpened', id: books.id });
    actor.send({ type: 'renameNameChanged', name: 'Novels' });
    actor.send({ type: 'renameRequested' });
    await vi.advanceTimersByTimeAsync(0);

    const { context } = actor.getSnapshot();
    expect(context.hasRenameFailed).toBe(true);
    expect(context.renamingViewId).toBe('1c7b6d2f-3e4a-4f6b-9c8d-0e1f2a3b4c5d');
    expect(context.renameName).toBe('Novels');
    expect(context.taskViews[0]?.name).toBe('Books');
  });

  it('renames the open "Errands" to "Shopping" and keeps its unsaved sort by due date', async () => {
    const errands = {
      id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Errands',
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [],
    };
    const renameTaskView = vi
      .fn<TaskViewApiInterface['renameTaskView']>()
      .mockResolvedValue({ type: 'saved', view: { ...errands, name: 'Shopping' } });
    const actor = await startTaskViewPicker({ taskViews: [errands], renameTaskView });

    actor.send({ type: 'viewChosen', id: errands.id });
    actor.send({ type: 'sortsEdited', edit: { type: 'sortAdded', property: 'due' } });
    actor.send({ type: 'renameOpened', id: errands.id });
    actor.send({ type: 'renameNameChanged', name: 'Shopping' });
    actor.send({ type: 'renameRequested' });
    await vi.advanceTimersByTimeAsync(0);

    const { context } = actor.getSnapshot();
    expect(context.taskViews[0]?.name).toBe('Shopping');
    expect(context.chosenViewId).toBe('0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c');
    expect(toDraftQuery(context).sorts).toEqual([{ property: 'due', direction: 'ascending' }]);
  });

  it('keeps the sort saved by a later autosave when an older rename answer of "Errands" arrives', async () => {
    const errands = {
      id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Errands',
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [],
    };
    const sorts = [{ property: 'due' as const, direction: 'ascending' as const }];
    const updateTaskView = vi
      .fn<TaskViewApiInterface['updateTaskView']>()
      .mockResolvedValue({ type: 'saved', view: { ...errands, sorts } });
    const renameTaskView = vi.fn<TaskViewApiInterface['renameTaskView']>().mockImplementation(
      () =>
        new Promise(resolve => {
          setTimeout(
            () => resolve({ type: 'saved', view: { ...errands, name: 'Shopping' } }),
            3000
          );
        })
    );
    const actor = await startTaskViewPicker({
      taskViews: [errands],
      updateTaskView,
      renameTaskView,
    });

    actor.send({ type: 'viewChosen', id: errands.id });
    actor.send({ type: 'renameOpened', id: errands.id });
    actor.send({ type: 'renameNameChanged', name: 'Shopping' });
    actor.send({ type: 'renameRequested' });
    actor.send({ type: 'sortsEdited', edit: { type: 'sortAdded', property: 'due' } });
    await vi.advanceTimersByTimeAsync(3000);

    expect(actor.getSnapshot().context.taskViews).toEqual([
      { ...errands, name: 'Shopping', sorts },
    ]);
  });
});
