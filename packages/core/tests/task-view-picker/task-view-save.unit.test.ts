import { describe, expect, it, vi } from 'vitest';
import { waitFor } from 'xstate';

import type { TaskViewApiInterface } from '../../src/task-view-picker/task-view-picker';
import { startTaskViewPicker } from '../_fixtures/task-view/started-task-view-picker';

describe('saving a task view', () => {
  it('creates "Replies" from All tasks, saves its sort, chooses it, and closes the save dialog', async () => {
    const created = {
      id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Replies',
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [],
    };
    const saved = {
      ...created,
      sorts: [{ property: 'priority' as const, direction: 'ascending' as const }],
    };
    const createTaskView = vi
      .fn<TaskViewApiInterface['createTaskView']>()
      .mockResolvedValue(created);
    const updateTaskView = vi
      .fn<TaskViewApiInterface['updateTaskView']>()
      .mockResolvedValue({ type: 'saved', view: saved });
    const actor = await startTaskViewPicker({ createTaskView, updateTaskView });

    actor.send({ type: 'sortsEdited', edit: { type: 'sortAdded', property: 'priority' } });
    actor.send({ type: 'saveOpened' });
    actor.send({ type: 'saveNameChanged', name: ' Replies ' });
    actor.send({ type: 'saveRequested' });
    const done = await waitFor(actor, snapshot => snapshot.context.draft === null);

    expect(createTaskView).toHaveBeenCalledWith({ name: ' Replies ' }, expect.any(AbortSignal));
    expect(updateTaskView).toHaveBeenCalledWith(
      {
        id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
        filter: { type: 'group', match: 'all', conditions: [] },
        sorts: [{ property: 'priority', direction: 'ascending' }],
      },
      expect.any(AbortSignal)
    );
    expect(done.value).toEqual({
      ready: { create: 'idle', autosave: 'saved', rename: 'idle', delete: 'idle' },
    });
    expect(done.context.chosenViewId).toBe('0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c');
    expect(done.context.taskViews).toEqual([saved]);
    expect(done.context.isSaveOpen).toBe(false);
  });

  it('keeps the typed name "Replies" after the save dialog closes and opens again', async () => {
    const actor = await startTaskViewPicker({});

    actor.send({ type: 'sortsEdited', edit: { type: 'sortAdded', property: 'due' } });
    actor.send({ type: 'saveOpened' });
    actor.send({ type: 'saveNameChanged', name: 'Replies' });
    actor.send({ type: 'saveClosed' });
    actor.send({ type: 'saveOpened' });

    expect(actor.getSnapshot().context.isSaveOpen).toBe(true);
    expect(actor.getSnapshot().context.saveName).toBe('Replies');
  });

  it('refuses a filter with no value chosen, and a blank name, without calling the server', async () => {
    const createTaskView = vi.fn<TaskViewApiInterface['createTaskView']>();
    const actor = await startTaskViewPicker({ createTaskView });

    actor.send({ type: 'filterEdited', edit: { type: 'conditionAdded', groupPath: [] } });
    actor.send({ type: 'saveNameChanged', name: 'Replies' });
    actor.send({ type: 'saveRequested' });
    const unfinished = actor.getSnapshot().context.saveProblems;
    actor.send({ type: 'filterEdited', edit: { type: 'cleared' } });
    actor.send({ type: 'sortsEdited', edit: { type: 'sortAdded', property: 'due' } });
    actor.send({ type: 'saveNameChanged', name: '   ' });
    actor.send({ type: 'saveRequested' });

    expect(unfinished).toEqual([{ field: 'filter', message: 'Choose a value for each filter.' }]);
    expect(actor.getSnapshot().context.saveProblems).toEqual([
      { field: 'name', message: 'Enter a name.' },
    ]);
    expect(actor.getSnapshot().value).toEqual({
      ready: { create: 'idle', autosave: 'saved', rename: 'idle', delete: 'idle' },
    });
    expect(createTaskView).not.toHaveBeenCalled();
  });

  it('closes the dialog and keeps saving the created view when its first save fails', async () => {
    vi.useFakeTimers();
    const created = {
      id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Replies',
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [],
    };
    const createTaskView = vi
      .fn<TaskViewApiInterface['createTaskView']>()
      .mockResolvedValue(created);
    const saved = {
      ...created,
      sorts: [{ property: 'due' as const, direction: 'ascending' as const }],
    };
    const updateTaskView = vi
      .fn<TaskViewApiInterface['updateTaskView']>()
      .mockRejectedValueOnce(new Error('The server did not answer'))
      .mockResolvedValue({ type: 'saved', view: saved });
    const actor = await startTaskViewPicker({ createTaskView, updateTaskView });

    actor.send({ type: 'sortsEdited', edit: { type: 'sortAdded', property: 'due' } });
    actor.send({ type: 'saveOpened' });
    actor.send({ type: 'saveNameChanged', name: 'Replies' });
    actor.send({ type: 'saveRequested' });
    await vi.advanceTimersByTimeAsync(0);
    const failed = actor.getSnapshot();
    await vi.advanceTimersByTimeAsync(1000);
    const done = actor.getSnapshot();
    vi.useRealTimers();

    expect(failed.value).toEqual({
      ready: { create: 'idle', autosave: 'waiting', rename: 'idle', delete: 'idle' },
    });
    expect(failed.context.isSaveOpen).toBe(false);
    expect(failed.context.chosenViewId).toBe('0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c');
    expect(createTaskView).toHaveBeenCalledOnce();
    expect(updateTaskView).toHaveBeenLastCalledWith(
      {
        id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
        filter: { type: 'group', match: 'all', conditions: [] },
        sorts: [{ property: 'due', direction: 'ascending' }],
      },
      expect.any(AbortSignal)
    );
    expect(done.value).toEqual({
      ready: { create: 'idle', autosave: 'saved', rename: 'idle', delete: 'idle' },
    });
    expect(done.context.taskViews).toEqual([saved]);
  });
});
