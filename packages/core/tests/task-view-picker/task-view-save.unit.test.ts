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
    const updateTaskView = vi.fn<TaskViewApiInterface['updateTaskView']>().mockResolvedValue(saved);
    const actor = await startTaskViewPicker({ createTaskView, updateTaskView });

    actor.send({ type: 'sortsEdited', edit: { type: 'sortAdded', property: 'priority' } });
    actor.send({ type: 'saveOpened' });
    actor.send({ type: 'saveRequested', name: ' Replies ' });
    const done = await waitFor(actor, snapshot => snapshot.context.draft === null);

    expect(createTaskView).toHaveBeenCalledWith({ name: ' Replies ' }, expect.any(AbortSignal));
    expect(updateTaskView).toHaveBeenCalledWith(
      {
        id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
        name: ' Replies ',
        filter: { type: 'group', match: 'all', conditions: [] },
        sorts: [{ property: 'priority', direction: 'ascending' }],
      },
      expect.any(AbortSignal)
    );
    expect(done.value).toBe('ready');
    expect(done.context.chosenViewId).toBe('0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c');
    expect(done.context.taskViews).toEqual([saved]);
    expect(done.context.isSaveOpen).toBe(false);
  });

  it('refuses a filter with no value chosen, and a blank name, without calling the server', async () => {
    const createTaskView = vi.fn<TaskViewApiInterface['createTaskView']>();
    const actor = await startTaskViewPicker({ createTaskView });

    actor.send({ type: 'filterEdited', edit: { type: 'conditionAdded', groupPath: [] } });
    actor.send({ type: 'saveRequested', name: 'Replies' });
    const unfinished = actor.getSnapshot().context.saveProblems;
    actor.send({ type: 'filterEdited', edit: { type: 'cleared' } });
    actor.send({ type: 'sortsEdited', edit: { type: 'sortAdded', property: 'due' } });
    actor.send({ type: 'saveRequested', name: '   ' });

    expect(unfinished).toEqual(['Choose a value for each filter.']);
    expect(actor.getSnapshot().context.saveProblems).toEqual(['Enter a name.']);
    expect(actor.getSnapshot().value).toBe('ready');
    expect(createTaskView).not.toHaveBeenCalled();
  });

  it('updates the chosen view "Replies" without creating another', async () => {
    const replies = {
      id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Replies',
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [],
    };
    const renamed = { ...replies, name: 'Answers' };
    const createTaskView = vi.fn<TaskViewApiInterface['createTaskView']>();
    const updateTaskView = vi
      .fn<TaskViewApiInterface['updateTaskView']>()
      .mockResolvedValue(renamed);
    const actor = await startTaskViewPicker({ taskViews: [replies], updateTaskView });

    actor.send({ type: 'viewChosen', id: replies.id });
    actor.send({ type: 'saveRequested', name: 'Answers' });
    const done = await waitFor(
      actor,
      snapshot => snapshot.context.taskViews[0]?.name === 'Answers'
    );

    expect(createTaskView).not.toHaveBeenCalled();
    expect(done.context.taskViews).toEqual([renamed]);
  });

  it('keeps the created view chosen when its first save fails, so the next save updates it', async () => {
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
    const updateTaskView = vi
      .fn<TaskViewApiInterface['updateTaskView']>()
      .mockRejectedValue(new Error('The server did not answer'));
    const actor = await startTaskViewPicker({ createTaskView, updateTaskView });

    actor.send({ type: 'sortsEdited', edit: { type: 'sortAdded', property: 'due' } });
    actor.send({ type: 'saveRequested', name: 'Replies' });
    const failed = await waitFor(actor, snapshot => snapshot.context.saveProblems.length > 0);

    expect(failed.context.saveProblems).toEqual(['Could not save the view. Try again.']);
    expect(failed.context.chosenViewId).toBe('0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c');
    expect(failed.context.draft?.sorts).toEqual([{ property: 'due', direction: 'ascending' }]);
  });
});
