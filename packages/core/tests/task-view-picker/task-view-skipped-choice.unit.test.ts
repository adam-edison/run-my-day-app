import { describe, expect, it, vi } from 'vitest';
import { waitFor } from 'xstate';

import {
  isNewViewEdited,
  skippedTaskView,
  type TaskViewApiInterface,
  toDraftQuery,
} from '../../src/task-view-picker/task-view-picker';
import { startTaskViewPicker } from '../_fixtures/task-view/started-task-view-picker';

describe('choosing the built-in Skipped view', () => {
  it('keeps an edited sort as a new view to save, and never saves it over Skipped', async () => {
    const updateTaskView = vi.fn<TaskViewApiInterface['updateTaskView']>();
    const actor = await startTaskViewPicker({ updateTaskView });

    actor.send({ type: 'viewChosen', id: skippedTaskView.id });
    const isEditedBefore = isNewViewEdited(actor.getSnapshot().context);
    actor.send({ type: 'sortsEdited', edit: { type: 'sortAdded', property: 'title' } });

    expect(isEditedBefore).toBe(false);
    expect(toDraftQuery(actor.getSnapshot().context)).toEqual({
      filter: {
        type: 'group',
        match: 'all',
        conditions: [{ type: 'condition', property: 'skippedAt', operator: 'isNotEmpty' }],
      },
      sorts: [
        { property: 'skippedAt', direction: 'descending' },
        { property: 'title', direction: 'ascending' },
      ],
      limit: null,
    });
    expect(isNewViewEdited(actor.getSnapshot().context)).toBe(true);
    expect(actor.getSnapshot().matches({ ready: { autosave: 'saved' } })).toBe(true);
    expect(updateTaskView).not.toHaveBeenCalled();
  });

  it('keeps Skipped chosen after the views reload', async () => {
    const actor = await startTaskViewPicker({});

    actor.send({ type: 'viewChosen', id: skippedTaskView.id });
    actor.send({ type: 'refreshed' });
    await waitFor(actor, snapshot => snapshot.matches('ready'));

    expect(actor.getSnapshot().context.chosenViewId).toBe('skipped');
    expect(actor.getSnapshot().context.isDeletedElsewhere).toBe(false);
  });
});
