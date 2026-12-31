import { describe, expect, it, vi } from 'vitest';
import { waitFor } from 'xstate';

import {
  recentlyAddedTaskView,
  isNewViewEdited,
  toDraftQuery,
  toShownQuery,
  type TaskViewApiInterface,
} from '../../src/task-view-picker/task-view-picker';
import { startTaskViewPicker } from '../_fixtures/task-view/started-task-view-picker';

describe('choosing the built-in Recently Added view', () => {
  it('shows the tasks of the last 7 days, newest first, with nothing to save until the filter changes', async () => {
    const actor = await startTaskViewPicker({});

    actor.send({ type: 'viewChosen', id: recentlyAddedTaskView.id });
    const { context } = actor.getSnapshot();

    expect(toShownQuery(context)).toEqual({
      isQueried: true,
      query: {
        id: 'recentlyAdded',
        filter: {
          type: 'group',
          match: 'all',
          conditions: [
            {
              type: 'condition',
              property: 'createdAt',
              operator: 'isAfter',
              value: { daysFromToday: -7 },
            },
          ],
        },
        sorts: [{ property: 'createdAt', direction: 'descending' }],
        manualOrder: [],
        limit: null,
      },
    });
    expect(isNewViewEdited(context)).toBe(false);
  });

  it('keeps an edited sort as a new view to save, and never saves it over Recently Added', async () => {
    const updateTaskView = vi.fn<TaskViewApiInterface['updateTaskView']>();
    const actor = await startTaskViewPicker({ updateTaskView });

    actor.send({ type: 'viewChosen', id: recentlyAddedTaskView.id });
    actor.send({ type: 'sortsEdited', edit: { type: 'sortAdded', property: 'title' } });

    expect(toDraftQuery(actor.getSnapshot().context)).toEqual({
      filter: recentlyAddedTaskView.filter,
      sorts: [
        { property: 'createdAt', direction: 'descending' },
        { property: 'title', direction: 'ascending' },
      ],
      limit: null,
    });
    expect(isNewViewEdited(actor.getSnapshot().context)).toBe(true);
    expect(actor.getSnapshot().matches({ ready: { autosave: 'saved' } })).toBe(true);
    expect(updateTaskView).not.toHaveBeenCalled();
  });

  it('keeps Recently Added chosen after the views reload', async () => {
    const actor = await startTaskViewPicker({});

    actor.send({ type: 'viewChosen', id: recentlyAddedTaskView.id });
    actor.send({ type: 'refreshed' });
    await waitFor(actor, snapshot => snapshot.matches('ready'));

    expect(actor.getSnapshot().context.chosenViewId).toBe('recentlyAdded');
    expect(actor.getSnapshot().context.isDeletedElsewhere).toBe(false);
  });
});
