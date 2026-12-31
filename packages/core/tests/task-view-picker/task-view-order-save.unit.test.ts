import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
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

describe('saving the manual order of a task view', () => {
  it('saves each drag at once, and tries again one second after the device fails to save', async () => {
    const errands = {
      id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
      createdAt,
      name: 'Errands',
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [{ property: 'manual' as const, direction: 'ascending' as const }],
      manualOrder: [payRent.id, buyMilk.id, callBank.id],
      limit: null,
    };
    const saveManualOrder = vi
      .fn<TaskViewApiInterface['saveManualOrder']>()
      .mockRejectedValueOnce(new Error('The device could not save'))
      .mockResolvedValue({ type: 'saved', view: errands });
    const actor = await startTaskViewPicker({ taskViews: [errands], saveManualOrder });
    const shownTaskIds = [payRent.id, buyMilk.id, callBank.id];

    actor.send({ type: 'viewChosen', id: errands.id });
    actor.send({ type: 'taskMoved', move: { shownTaskIds, taskId: callBank.id, toIndex: 0 } });
    await vi.advanceTimersByTimeAsync(0);
    const callsAfterDrag = saveManualOrder.mock.calls.length;
    await vi.advanceTimersByTimeAsync(1000);

    expect(callsAfterDrag).toBe(1);
    expect(saveManualOrder).toHaveBeenCalledTimes(2);
    expect(saveManualOrder).toHaveBeenLastCalledWith(
      { id: errands.id, taskIds: [callBank.id, payRent.id, buyMilk.id] },
      expect.any(AbortSignal)
    );
    expect(actor.getSnapshot().context.unsavedOrders).toEqual([]);
  });

  it('keeps a drag made while the views reload, and saves it after the reload', async () => {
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
    const actor = await startTaskViewPicker({ taskViews: [errands], saveManualOrder });
    const shownTaskIds = [payRent.id, buyMilk.id];

    actor.send({ type: 'viewChosen', id: errands.id });
    actor.send({ type: 'refreshed' });
    actor.send({ type: 'taskMoved', move: { shownTaskIds, taskId: buyMilk.id, toIndex: 0 } });
    await vi.advanceTimersByTimeAsync(0);

    expect(actor.getSnapshot().context.taskViews[0]?.manualOrder).toEqual([buyMilk.id, payRent.id]);
    expect(saveManualOrder).toHaveBeenCalledExactlyOnceWith(
      { id: errands.id, taskIds: [buyMilk.id, payRent.id] },
      expect.any(AbortSignal)
    );
  });

  it('puts a joined task last with its own change, and offers no Reset for it', async () => {
    const errands = {
      id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
      createdAt,
      name: 'Errands',
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [{ property: 'manual' as const, direction: 'ascending' as const }],
      manualOrder: [payRent.id, buyMilk.id],
      limit: null,
    };
    const addToManualOrder = vi
      .fn<TaskViewApiInterface['addToManualOrder']>()
      .mockResolvedValue({ type: 'saved', view: errands });
    const saveManualOrder = vi.fn<TaskViewApiInterface['saveManualOrder']>();
    const actor = await startTaskViewPicker({
      taskViews: [errands],
      addToManualOrder,
      saveManualOrder,
    });
    const request = { id: errands.id, taskIds: [callBank.id] };

    actor.send({ type: 'viewChosen', id: errands.id });
    actor.send({ type: 'tasksJoined', request });
    await vi.advanceTimersByTimeAsync(0);

    const { context } = actor.getSnapshot();
    expect(addToManualOrder).toHaveBeenCalledExactlyOnceWith(request, expect.any(AbortSignal));
    expect(saveManualOrder).not.toHaveBeenCalled();
    expect(context.taskViews[0]?.manualOrder).toEqual([payRent.id, buyMilk.id, callBank.id]);
    expect(isViewChangedSinceOpened(context)).toBe(false);
  });
});
