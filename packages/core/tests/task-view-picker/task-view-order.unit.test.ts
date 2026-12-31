import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  hasMovableTasks,
  type TaskViewApiInterface,
  toDraftQuery,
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

describe('choosing Manual for a task view', () => {
  it('makes "Errands" manual in the order on the screen, without a question the first time', async () => {
    const errands = {
      id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
      createdAt,
      name: 'Errands',
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [{ property: 'title' as const, direction: 'ascending' as const }],
      manualOrder: [],
      limit: null,
    };
    const manualSorts = [{ property: 'manual' as const, direction: 'ascending' as const }];
    const manualErrands = {
      ...errands,
      sorts: manualSorts,
      manualOrder: [buyMilk.id, callBank.id, payRent.id],
    };
    const saveManualOrder = vi
      .fn<TaskViewApiInterface['saveManualOrder']>()
      .mockResolvedValue({ type: 'saved', view: manualErrands });
    const updateTaskView = vi
      .fn<TaskViewApiInterface['updateTaskView']>()
      .mockResolvedValue({ type: 'saved', view: manualErrands });
    const actor = await startTaskViewPicker({
      taskViews: [errands],
      saveManualOrder,
      updateTaskView,
    });

    actor.send({ type: 'viewChosen', id: errands.id });
    actor.send({ type: 'manualChosen', shownTasks: [buyMilk, callBank, payRent] });
    const { orderQuestion } = actor.getSnapshot().context;
    await vi.advanceTimersByTimeAsync(1000);

    expect(orderQuestion).toBeNull();
    expect(saveManualOrder).toHaveBeenCalledExactlyOnceWith(
      { id: errands.id, taskIds: [buyMilk.id, callBank.id, payRent.id] },
      expect.any(AbortSignal)
    );
    expect(updateTaskView).toHaveBeenCalledExactlyOnceWith(
      { id: errands.id, filter: errands.filter, sorts: manualSorts, limit: null },
      expect.any(AbortSignal)
    );
    expect(actor.getSnapshot().context.taskViews).toEqual([manualErrands]);
    expect(hasMovableTasks(actor.getSnapshot().context)).toBe(true);
  });

  it('asks which order to use when the last manual order differs, and uses the answer', async () => {
    const errands = {
      id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
      createdAt,
      name: 'Errands',
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [{ property: 'title' as const, direction: 'ascending' as const }],
      manualOrder: [payRent.id, buyMilk.id, callBank.id],
      limit: null,
    };
    const saveManualOrder = vi
      .fn<TaskViewApiInterface['saveManualOrder']>()
      .mockResolvedValue({ type: 'saved', view: errands });
    const actor = await startTaskViewPicker({ taskViews: [errands], saveManualOrder });
    const shownTasks = [buyMilk, callBank, payRent];

    actor.send({ type: 'viewChosen', id: errands.id });
    actor.send({ type: 'manualChosen', shownTasks });
    const asked = actor.getSnapshot().context;
    actor.send({ type: 'manualCanceled' });
    const canceled = actor.getSnapshot().context;
    actor.send({ type: 'manualChosen', shownTasks });
    actor.send({ type: 'lastOrderUsed' });
    const last = actor.getSnapshot().context;
    actor.send({
      type: 'sortsEdited',
      edit: { type: 'sortChanged', index: 0, sort: { property: 'title', direction: 'ascending' } },
    });
    actor.send({ type: 'manualChosen', shownTasks });
    actor.send({ type: 'screenOrderUsed' });
    const screen = actor.getSnapshot().context;

    expect(asked.orderQuestion).toEqual({
      lastOrder: [payRent.id, buyMilk.id, callBank.id],
      screenOrder: [buyMilk.id, callBank.id, payRent.id],
    });
    expect(toDraftQuery(asked).sorts).toEqual([{ property: 'title', direction: 'ascending' }]);
    expect(canceled.orderQuestion).toBeNull();
    expect(toDraftQuery(canceled).sorts).toEqual([{ property: 'title', direction: 'ascending' }]);
    expect(toDraftQuery(last).sorts).toEqual([{ property: 'manual', direction: 'ascending' }]);
    expect(last.taskViews[0]?.manualOrder).toEqual([payRent.id, buyMilk.id, callBank.id]);
    expect(screen.taskViews[0]?.manualOrder).toEqual([buyMilk.id, callBank.id, payRent.id]);
  });

  it('allows no dragging in a view sorted by title, and none during a search', async () => {
    const errands = {
      id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
      createdAt,
      name: 'Errands',
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [{ property: 'manual' as const, direction: 'ascending' as const }],
      manualOrder: [payRent.id, buyMilk.id],
      limit: null,
    };
    const reading = {
      ...errands,
      id: '1c7b6d2f-3e4a-4f6b-9c8d-0e1f2a3b4c5d',
      name: 'Reading',
      sorts: [{ property: 'title' as const, direction: 'ascending' as const }],
    };
    const actor = await startTaskViewPicker({ taskViews: [errands, reading] });

    actor.send({ type: 'viewChosen', id: reading.id });
    const isTitleViewMovable = hasMovableTasks(actor.getSnapshot().context);
    actor.send({ type: 'viewChosen', id: errands.id });
    actor.send({ type: 'searched', search: 'rent' });
    const isSearchedViewMovable = hasMovableTasks(actor.getSnapshot().context);
    actor.send({ type: 'searched', search: '' });

    expect(isTitleViewMovable).toBe(false);
    expect(isSearchedViewMovable).toBe(false);
    expect(hasMovableTasks(actor.getSnapshot().context)).toBe(true);
  });
});
