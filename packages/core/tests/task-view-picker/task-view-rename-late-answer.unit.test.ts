import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { type TaskViewApiInterface } from '../../src/task-view-picker/task-view-picker';
import { startTaskViewPicker } from '../_fixtures/task-view/started-task-view-picker';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a rename answer that arrives late', () => {
  it('keeps the sort saved by a later autosave when an older rename answer of "Errands" arrives', async () => {
    const errands = {
      id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Errands',
      manualOrder: [],
      limit: null,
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
