import { describe, expect, it, vi } from 'vitest';
import { waitFor } from 'xstate';

import {
  inboxTaskView,
  isNewViewEdited,
  toDraftQuery,
  toShownQuery,
  type TaskViewApiInterface,
} from '../../src/task-view-picker/task-view-picker';
import { startTaskViewPicker } from '../_fixtures/task-view/started-task-view-picker';

describe('choosing the built-in Inbox view', () => {
  it('shows the Inbox filter, with nothing to save until the filter changes', async () => {
    const actor = await startTaskViewPicker({});

    actor.send({ type: 'viewChosen', id: inboxTaskView.id });
    const { context } = actor.getSnapshot();

    expect(toShownQuery(context)).toEqual({
      isQueried: true,
      query: { filter: inboxTaskView.filter, sorts: [], manualOrder: [] },
    });
    expect(isNewViewEdited(context)).toBe(false);
  });

  it('keeps an edited Inbox filter as a new view to save, and never saves it over the Inbox view', async () => {
    const updateTaskView = vi.fn<TaskViewApiInterface['updateTaskView']>();
    const actor = await startTaskViewPicker({ updateTaskView });

    actor.send({ type: 'viewChosen', id: inboxTaskView.id });
    actor.send({ type: 'sortsEdited', edit: { type: 'sortAdded', property: 'title' } });

    expect(toDraftQuery(actor.getSnapshot().context)).toEqual({
      filter: inboxTaskView.filter,
      sorts: [{ property: 'title', direction: 'ascending' }],
    });
    expect(isNewViewEdited(actor.getSnapshot().context)).toBe(true);
    expect(actor.getSnapshot().matches({ ready: { autosave: 'saved' } })).toBe(true);
    expect(updateTaskView).not.toHaveBeenCalled();
  });

  it('keeps the Inbox view chosen after the views reload', async () => {
    const actor = await startTaskViewPicker({});

    actor.send({ type: 'viewChosen', id: inboxTaskView.id });
    actor.send({ type: 'refreshed' });
    await waitFor(actor, snapshot => snapshot.matches('ready'));

    expect(actor.getSnapshot().context.chosenViewId).toBe('inbox');
    expect(actor.getSnapshot().context.isDeletedElsewhere).toBe(false);
  });
});
