import { describe, expect, it } from 'vitest';

import { startTaskViewPicker } from '../_fixtures/task-view/started-task-view-picker';

describe('the typed name in the rename window of a task view', () => {
  it('keeps the typed name of "Reading" for the next time when the window is left, and drops it when the window is closed', async () => {
    const reading = {
      id: '1c7b6d2f-3e4a-4f6b-9c8d-0e1f2a3b4c5d',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Reading',
      manualOrder: [],
      limit: null,
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [],
    };
    const actor = await startTaskViewPicker({ taskViews: [reading] });

    actor.send({ type: 'renameOpened', id: reading.id });
    actor.send({ type: 'renameNameChanged', name: 'Books' });
    actor.send({ type: 'renameLeft' });
    const openAfterLeaving = actor.getSnapshot().context.renamingViewId;
    actor.send({ type: 'renameOpened', id: reading.id });
    const nameAfterLeaving = actor.getSnapshot().context.renameName;
    actor.send({ type: 'renameClosed' });
    actor.send({ type: 'renameOpened', id: reading.id });

    expect(openAfterLeaving).toBeNull();
    expect(nameAfterLeaving).toBe('Books');
    expect(actor.getSnapshot().context.renameName).toBe('Reading');
  });
});
