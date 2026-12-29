import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  isViewChangedSinceOpened,
  type TaskViewApiInterface,
  toKeptTaskViewEdit,
  toShownQuery,
} from '../../src/task-view-picker/task-view-picker';
import { startTaskViewPicker } from '../_fixtures/task-view/started-task-view-picker';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('editing the limit of a chosen task view', () => {
  it('shows "Errands" with a limit of 2 tasks at once, and saves it one second later', async () => {
    const errands = {
      id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Errands',
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [{ property: 'due' as const, direction: 'ascending' as const }],
      manualOrder: [],
      limit: null,
    };
    const limit = { unit: 'tasks' as const, count: 2 };
    const updateTaskView = vi
      .fn<TaskViewApiInterface['updateTaskView']>()
      .mockResolvedValue({ type: 'saved', view: { ...errands, limit } });
    const actor = await startTaskViewPicker({ taskViews: [errands], updateTaskView });

    actor.send({ type: 'viewChosen', id: errands.id });
    actor.send({ type: 'limitEdited', limit });
    const shown = toShownQuery(actor.getSnapshot().context);
    const callsAtOnce = updateTaskView.mock.calls.length;
    await vi.advanceTimersByTimeAsync(1000);

    expect(shown.query.limit).toEqual({ unit: 'tasks', count: 2 });
    expect(callsAtOnce).toBe(0);
    expect(updateTaskView).toHaveBeenCalledExactlyOnceWith(
      {
        id: errands.id,
        filter: errands.filter,
        sorts: errands.sorts,
        limit: { unit: 'tasks', count: 2 },
      },
      expect.any(AbortSignal)
    );
    expect(actor.getSnapshot().context.taskViews).toEqual([{ ...errands, limit }]);
  });

  it('keeps the limit of "Errands" when its sort changes', async () => {
    const errands = {
      id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Errands',
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [],
      manualOrder: [],
      limit: { unit: 'minutes' as const, count: 25 },
    };
    const sorts = [{ property: 'title' as const, direction: 'ascending' as const }];
    const updateTaskView = vi
      .fn<TaskViewApiInterface['updateTaskView']>()
      .mockResolvedValue({ type: 'saved', view: { ...errands, sorts } });
    const actor = await startTaskViewPicker({ taskViews: [errands], updateTaskView });

    actor.send({ type: 'viewChosen', id: errands.id });
    actor.send({ type: 'sortsEdited', edit: { type: 'sortAdded', property: 'title' } });
    await vi.advanceTimersByTimeAsync(1000);

    expect(updateTaskView).toHaveBeenCalledExactlyOnceWith(
      { id: errands.id, filter: errands.filter, sorts, limit: { unit: 'minutes', count: 25 } },
      expect.any(AbortSignal)
    );
  });

  it('keeps an unsaved limit of "Errands" through a reload, and saves it after the reload', async () => {
    const errands = {
      id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Errands',
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [],
      manualOrder: [],
      limit: null,
    };
    const limit = { unit: 'steps' as const, count: 3 };
    const updateTaskView = vi
      .fn<TaskViewApiInterface['updateTaskView']>()
      .mockResolvedValue({ type: 'saved', view: { ...errands, limit } });
    const before = await startTaskViewPicker({ taskViews: [errands] });
    before.send({ type: 'viewChosen', id: errands.id });
    before.send({ type: 'limitEdited', limit });
    const [kept] = toKeptTaskViewEdit(before.getSnapshot().context);
    before.stop();
    const after = await startTaskViewPicker({ taskViews: [errands], updateTaskView });

    after.send({ type: 'editRestored', edit: kept! });
    await vi.advanceTimersByTimeAsync(1000);

    expect(updateTaskView.mock.calls.map(([request]) => request.limit)).toEqual([
      { unit: 'steps', count: 3 },
    ]);
    expect(toShownQuery(after.getSnapshot().context).query.limit).toEqual({
      unit: 'steps',
      count: 3,
    });
  });

  it('resets "Errands" to its limit of 25 minutes after the limit was removed', async () => {
    const errands = {
      id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Errands',
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [],
      manualOrder: [],
      limit: { unit: 'minutes' as const, count: 25 },
    };
    const updateTaskView = vi
      .fn<TaskViewApiInterface['updateTaskView']>()
      .mockResolvedValueOnce({ type: 'saved', view: { ...errands, limit: null } })
      .mockResolvedValue({ type: 'saved', view: errands });
    const actor = await startTaskViewPicker({ taskViews: [errands], updateTaskView });

    actor.send({ type: 'viewChosen', id: errands.id });
    actor.send({ type: 'limitEdited', limit: null });
    await vi.advanceTimersByTimeAsync(1000);
    const isChanged = isViewChangedSinceOpened(actor.getSnapshot().context);
    actor.send({ type: 'viewReset' });
    await vi.advanceTimersByTimeAsync(1000);

    expect(isChanged).toBe(true);
    expect(isViewChangedSinceOpened(actor.getSnapshot().context)).toBe(false);
    expect(actor.getSnapshot().context.taskViews).toEqual([errands]);
  });
});
