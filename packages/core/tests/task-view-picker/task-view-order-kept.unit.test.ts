import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  hasMovableTasks,
  isViewChangedSinceOpened,
  type TaskViewApiInterface,
} from '../../src/task-view-picker/task-view-picker';
import { startTaskViewPicker } from '../_fixtures/task-view/started-task-view-picker';

const createdAt = '2026-12-10T10:00:00.000Z';
const payRent = { id: '1a6a5c1e-0000-4000-8000-000000000001', createdAt };
const buyMilk = { id: '1a6a5c1e-0000-4000-8000-000000000002', createdAt };
const callBank = { id: '1a6a5c1e-0000-4000-8000-000000000003', createdAt };

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('keeping the manual order of a task view', () => {
  it('resets "Errands" to the order it was opened with, and keeps the joined task last', async () => {
    const errands = {
      id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
      createdAt,
      name: 'Errands',
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [{ property: 'manual' as const, direction: 'ascending' as const }],
      manualOrder: [payRent.id, buyMilk.id],
      limit: null,
    };
    const saveManualOrder = vi
      .fn<TaskViewApiInterface['saveManualOrder']>()
      .mockResolvedValue({ type: 'saved', view: errands });
    const addToManualOrder = vi
      .fn<TaskViewApiInterface['addToManualOrder']>()
      .mockResolvedValue({ type: 'saved', view: errands });
    const actor = await startTaskViewPicker({
      taskViews: [errands],
      saveManualOrder,
      addToManualOrder,
    });
    const shownTaskIds = [payRent.id, buyMilk.id];

    actor.send({ type: 'viewChosen', id: errands.id });
    actor.send({ type: 'taskMoved', move: { shownTaskIds, taskId: buyMilk.id, toIndex: 0 } });
    const isChangedByDrag = isViewChangedSinceOpened(actor.getSnapshot().context);
    actor.send({ type: 'tasksJoined', request: { id: errands.id, taskIds: [callBank.id] } });
    actor.send({ type: 'viewReset' });
    await vi.advanceTimersByTimeAsync(0);

    expect(isChangedByDrag).toBe(true);
    expect(saveManualOrder).toHaveBeenLastCalledWith(
      { id: errands.id, taskIds: [payRent.id, buyMilk.id, callBank.id] },
      expect.any(AbortSignal)
    );
    expect(isViewChangedSinceOpened(actor.getSnapshot().context)).toBe(false);
  });

  it('keeps the order without dragging when "Errands" is deleted elsewhere, and saves it as "Chores"', async () => {
    const errands = {
      id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
      createdAt,
      name: 'Errands',
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [{ property: 'manual' as const, direction: 'ascending' as const }],
      manualOrder: [payRent.id, buyMilk.id],
      limit: null,
    };
    const chores = { ...errands, id: '1c7b6d2f-3e4a-4f6b-9c8d-0e1f2a3b4c5d', name: 'Chores' };
    const listTaskViews = vi
      .fn<TaskViewApiInterface['listTaskViews']>()
      .mockResolvedValueOnce([errands])
      .mockResolvedValue([]);
    const createTaskView = vi
      .fn<TaskViewApiInterface['createTaskView']>()
      .mockResolvedValue(chores);
    const actor = await startTaskViewPicker({ listTaskViews, createTaskView });

    actor.send({ type: 'viewChosen', id: errands.id });
    const wasMovable = hasMovableTasks(actor.getSnapshot().context);
    actor.send({ type: 'refreshed' });
    await vi.advanceTimersByTimeAsync(0);
    const deleted = actor.getSnapshot().context;
    actor.send({ type: 'saveNameChanged', name: 'Chores' });
    actor.send({ type: 'saveRequested' });
    await vi.advanceTimersByTimeAsync(0);

    expect(wasMovable).toBe(true);
    expect(deleted.isDeletedElsewhere).toBe(true);
    expect(hasMovableTasks(deleted)).toBe(false);
    expect(createTaskView).toHaveBeenCalledWith(
      {
        name: 'Chores',
        filter: errands.filter,
        sorts: errands.sorts,
        manualOrder: [payRent.id, buyMilk.id],
        limit: null,
      },
      expect.any(AbortSignal)
    );
    expect(hasMovableTasks(actor.getSnapshot().context)).toBe(true);
  });
});
