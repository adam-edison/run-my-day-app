import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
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

describe('saving a chosen task view again after a failure or a reload', () => {
  it('tries again one second after the device fails to save, and not sooner', async () => {
    const replies = {
      id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Replies',
      manualOrder: [],
      limit: null,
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

  it('chooses "Replies" again and saves its kept sort after a reload', async () => {
    const replies = {
      id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Replies',
      manualOrder: [],
      limit: null,
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [],
    };
    const sorts = [{ property: 'due' as const, direction: 'ascending' as const }];
    const updateTaskView = vi
      .fn<TaskViewApiInterface['updateTaskView']>()
      .mockResolvedValue({ type: 'saved', view: { ...replies, sorts } });
    const actor = await startTaskViewPicker({ taskViews: [replies], updateTaskView });
    const draft = { filter: replies.filter, sorts };

    actor.send({ type: 'editRestored', edit: { viewId: replies.id, draft, saveName: '' } });
    await vi.advanceTimersByTimeAsync(1000);

    expect(actor.getSnapshot().context.chosenViewId).toBe(replies.id);
    expect(updateTaskView).toHaveBeenCalledWith(
      { id: replies.id, ...draft, limit: null },
      expect.any(AbortSignal)
    );
    expect(toTaskViewSaveStatus(actor.getSnapshot())).toBe('saved');
  });
});
