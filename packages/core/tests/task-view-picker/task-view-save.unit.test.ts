import { describe, expect, it, vi } from 'vitest';
import { waitFor } from 'xstate';

import type { TaskViewApiInterface } from '../../src/task-view-picker/task-view-picker';
import { startTaskViewPicker } from '../_fixtures/task-view/started-task-view-picker';

describe('saving a task view', () => {
  it('creates "Replies" from All tasks with its sort, chooses it, and closes the save dialog', async () => {
    const saved = {
      id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Replies',
      manualOrder: [],
      limit: null,
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [{ property: 'priority' as const, direction: 'ascending' as const }],
    };
    const createTaskView = vi.fn<TaskViewApiInterface['createTaskView']>().mockResolvedValue(saved);
    const updateTaskView = vi.fn<TaskViewApiInterface['updateTaskView']>();
    const actor = await startTaskViewPicker({ createTaskView, updateTaskView });

    actor.send({ type: 'sortsEdited', edit: { type: 'sortAdded', property: 'priority' } });
    actor.send({ type: 'saveOpened' });
    actor.send({ type: 'saveNameChanged', name: ' Replies ' });
    actor.send({ type: 'saveRequested' });
    const done = await waitFor(actor, snapshot => snapshot.context.draft === null);

    expect(createTaskView).toHaveBeenCalledWith(
      {
        name: ' Replies ',
        filter: { type: 'group', match: 'all', conditions: [] },
        sorts: [{ property: 'priority', direction: 'ascending' }],
        manualOrder: [],
        limit: null,
      },
      expect.any(AbortSignal)
    );
    expect(updateTaskView).not.toHaveBeenCalled();
    expect(done.value).toEqual({
      ready: { create: 'idle', autosave: 'saved', rename: 'idle', delete: 'idle', order: 'saved' },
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
    expect(actor.getSnapshot().matches({ ready: { create: 'idle' } })).toBe(true);
    expect(createTaskView).not.toHaveBeenCalled();
  });

  it('keeps the dialog open with "Replies" when the device fails to create the view', async () => {
    const createTaskView = vi
      .fn<TaskViewApiInterface['createTaskView']>()
      .mockRejectedValue(new Error('The device could not save'));
    const actor = await startTaskViewPicker({ createTaskView });

    actor.send({ type: 'sortsEdited', edit: { type: 'sortAdded', property: 'due' } });
    actor.send({ type: 'saveOpened' });
    actor.send({ type: 'saveNameChanged', name: 'Replies' });
    actor.send({ type: 'saveRequested' });
    const failed = await waitFor(actor, snapshot => snapshot.context.hasSaveFailed);

    expect(failed.context.isSaveOpen).toBe(true);
    expect(failed.context.saveName).toBe('Replies');
    expect(failed.context.chosenViewId).toBeNull();
  });
});
