import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  isNewViewEdited,
  isViewChangedSinceOpened,
  type TaskViewApiInterface,
  toTaskViewSaveStatus,
} from '../../src/task-view-picker/task-view-picker';
import { startTaskViewPicker } from '../_fixtures/task-view/started-task-view-picker';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('saving a chosen task view on its own', () => {
  it('saves two quick sort edits to "Replies" once, one second after the last edit', async () => {
    const replies = {
      id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Replies',
      manualOrder: [],
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [],
    };
    const saved = {
      ...replies,
      sorts: [
        { property: 'due' as const, direction: 'ascending' as const },
        { property: 'title' as const, direction: 'ascending' as const },
      ],
    };
    const updateTaskView = vi
      .fn<TaskViewApiInterface['updateTaskView']>()
      .mockResolvedValue({ type: 'saved', view: saved });
    const actor = await startTaskViewPicker({ taskViews: [replies], updateTaskView });

    actor.send({ type: 'viewChosen', id: replies.id });
    actor.send({ type: 'sortsEdited', edit: { type: 'sortAdded', property: 'due' } });
    await vi.advanceTimersByTimeAsync(600);
    actor.send({ type: 'sortsEdited', edit: { type: 'sortAdded', property: 'title' } });
    await vi.advanceTimersByTimeAsync(600);
    const waiting = actor.getSnapshot();
    await vi.advanceTimersByTimeAsync(400);
    const done = actor.getSnapshot();

    expect(toTaskViewSaveStatus(waiting)).toBe('saving');
    expect(isNewViewEdited(waiting.context)).toBe(false);
    expect(updateTaskView).toHaveBeenCalledOnce();
    expect(updateTaskView).toHaveBeenCalledWith(
      {
        id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
        filter: { type: 'group', match: 'all', conditions: [] },
        sorts: [
          { property: 'due', direction: 'ascending' },
          { property: 'title', direction: 'ascending' },
        ],
      },
      expect.any(AbortSignal)
    );
    expect(toTaskViewSaveStatus(done)).toBe('saved');
    expect(done.context.taskViews).toEqual([saved]);
    expect(done.context.draft).toBeNull();
  });

  it('does not save a filter with no value chosen, and saves it once the value is typed', async () => {
    const replies = {
      id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Replies',
      manualOrder: [],
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [],
    };
    const updateTaskView = vi
      .fn<TaskViewApiInterface['updateTaskView']>()
      .mockResolvedValue({ type: 'saved', view: replies });
    const actor = await startTaskViewPicker({ taskViews: [replies], updateTaskView });

    actor.send({ type: 'viewChosen', id: replies.id });
    actor.send({ type: 'filterEdited', edit: { type: 'conditionAdded', groupPath: [] } });
    await vi.advanceTimersByTimeAsync(2000);
    const unfinished = actor.getSnapshot();
    actor.send({
      type: 'filterEdited',
      edit: {
        type: 'conditionChanged',
        place: { groupPath: [], index: 0 },
        change: { type: 'value', value: 'reply' },
      },
    });
    await vi.advanceTimersByTimeAsync(1000);

    expect(toTaskViewSaveStatus(unfinished)).toBe('invalid');
    expect(updateTaskView).toHaveBeenCalledOnce();
    expect(updateTaskView.mock.calls[0]?.[0].filter).toEqual({
      type: 'group',
      match: 'all',
      conditions: [{ type: 'condition', property: 'title', operator: 'contains', value: 'reply' }],
    });
  });

  it('resets "Replies" to its sort when it was opened, and saves that', async () => {
    const replies = {
      id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Replies',
      manualOrder: [],
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [{ property: 'due' as const, direction: 'ascending' as const }],
    };
    const changed = { ...replies, sorts: [] };
    const updateTaskView = vi
      .fn<TaskViewApiInterface['updateTaskView']>()
      .mockResolvedValueOnce({ type: 'saved', view: changed })
      .mockResolvedValueOnce({ type: 'saved', view: replies });
    const actor = await startTaskViewPicker({ taskViews: [replies], updateTaskView });

    actor.send({ type: 'viewChosen', id: replies.id });
    actor.send({ type: 'sortsEdited', edit: { type: 'sortRemoved', index: 0 } });
    await vi.advanceTimersByTimeAsync(1000);
    const isChangedAfterSave = isViewChangedSinceOpened(actor.getSnapshot().context);
    actor.send({ type: 'viewReset' });
    await vi.advanceTimersByTimeAsync(1000);
    const done = actor.getSnapshot();

    expect(isChangedAfterSave).toBe(true);
    expect(updateTaskView).toHaveBeenLastCalledWith(
      {
        id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
        filter: { type: 'group', match: 'all', conditions: [] },
        sorts: [{ property: 'due', direction: 'ascending' }],
      },
      expect.any(AbortSignal)
    );
    expect(isViewChangedSinceOpened(done.context)).toBe(false);
    expect(done.context.taskViews).toEqual([replies]);
  });

  it('saves the edit to "Replies" at once when "Bills" is chosen during the pause', async () => {
    const replies = {
      id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Replies',
      manualOrder: [],
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [],
    };
    const bills = { ...replies, id: '1c7b6d2f-3a4e-4f6b-9c8d-0e1f2a3b4c5d', name: 'Bills' };
    const saved = {
      ...replies,
      sorts: [{ property: 'due' as const, direction: 'ascending' as const }],
    };
    const updateTaskView = vi
      .fn<TaskViewApiInterface['updateTaskView']>()
      .mockResolvedValue({ type: 'saved', view: saved });
    const actor = await startTaskViewPicker({ taskViews: [replies, bills], updateTaskView });

    actor.send({ type: 'viewChosen', id: replies.id });
    actor.send({ type: 'sortsEdited', edit: { type: 'sortAdded', property: 'due' } });
    actor.send({ type: 'viewChosen', id: bills.id });
    await vi.advanceTimersByTimeAsync(0);

    expect(updateTaskView).toHaveBeenCalledWith(
      {
        id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
        filter: { type: 'group', match: 'all', conditions: [] },
        sorts: [{ property: 'due', direction: 'ascending' }],
      },
      expect.any(AbortSignal)
    );
    expect(actor.getSnapshot().context.chosenViewId).toBe(bills.id);
    expect(actor.getSnapshot().context.taskViews).toEqual([saved, bills]);
  });

  it('tries again one second after the device fails to save, and not sooner', async () => {
    const replies = {
      id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Replies',
      manualOrder: [],
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [],
    };
    const saved = {
      ...replies,
      sorts: [{ property: 'due' as const, direction: 'ascending' as const }],
    };
    const updateTaskView = vi
      .fn<TaskViewApiInterface['updateTaskView']>()
      .mockRejectedValueOnce(new Error('The device could not save'))
      .mockResolvedValue({ type: 'saved', view: saved });
    const actor = await startTaskViewPicker({ taskViews: [replies], updateTaskView });

    actor.send({ type: 'viewChosen', id: replies.id });
    actor.send({ type: 'sortsEdited', edit: { type: 'sortAdded', property: 'due' } });
    await vi.advanceTimersByTimeAsync(1000);
    const failed = actor.getSnapshot();
    await vi.advanceTimersByTimeAsync(999);
    const callsBeforeRetry = updateTaskView.mock.calls.length;
    await vi.advanceTimersByTimeAsync(1);

    expect(toTaskViewSaveStatus(failed)).toBe('saving');
    expect(callsBeforeRetry).toBe(1);
    expect(updateTaskView).toHaveBeenCalledTimes(2);
    expect(toTaskViewSaveStatus(actor.getSnapshot())).toBe('saved');
    expect(actor.getSnapshot().context.taskViews).toEqual([saved]);
  });
});
