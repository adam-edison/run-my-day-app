import { describe, expect, it } from 'vitest';

import { isNewViewEdited } from '../../src/task-view-picker/task-view-picker';
import { startTaskViewPicker } from '../_fixtures/task-view/started-task-view-picker';

describe('a task view being edited', () => {
  it('starts from the chosen view, keeps the edit, and drops it when another view is chosen', async () => {
    const replies = {
      id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Replies',
      manualOrder: [],
      limit: null,
      filter: {
        type: 'group' as const,
        match: 'all' as const,
        conditions: [
          {
            type: 'condition' as const,
            property: 'title' as const,
            operator: 'contains' as const,
            value: 'reply',
          },
        ],
      },
      sorts: [{ property: 'due' as const, direction: 'ascending' as const }],
    };
    const actor = await startTaskViewPicker({ taskViews: [replies] });

    actor.send({ type: 'viewChosen', id: replies.id });
    actor.send({
      type: 'filterEdited',
      edit: { type: 'matchChanged', groupPath: [], match: 'any' },
    });
    const edited = actor.getSnapshot().context.draft;
    actor.send({ type: 'viewChosen', id: null });

    expect(edited).toEqual({
      filter: { ...replies.filter, match: 'any' },
      sorts: [{ property: 'due', direction: 'ascending' }],
      limit: null,
    });
    expect(actor.getSnapshot().context.draft).toBeNull();
  });

  it('starts from no conditions and no sorts on All tasks', async () => {
    const actor = await startTaskViewPicker({});

    actor.send({ type: 'sortsEdited', edit: { type: 'sortAdded', property: 'priority' } });

    expect(actor.getSnapshot().context.draft).toEqual({
      filter: { type: 'group', match: 'all', conditions: [] },
      sorts: [{ property: 'priority', direction: 'ascending' }],
      limit: null,
    });
  });

  it('counts a sort added and then removed on All tasks as nothing to save', async () => {
    const actor = await startTaskViewPicker({});

    actor.send({ type: 'sortsEdited', edit: { type: 'sortAdded', property: 'due' } });
    const isEditedWithSort = isNewViewEdited(actor.getSnapshot().context);
    actor.send({ type: 'sortsEdited', edit: { type: 'sortRemoved', index: 0 } });

    expect(isEditedWithSort).toBe(true);
    expect(isNewViewEdited(actor.getSnapshot().context)).toBe(false);
  });
});
