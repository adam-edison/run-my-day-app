import { describe, expect, it, vi } from 'vitest';
import { createActor, waitFor } from 'xstate';

import type { ActivityEvent } from '../../src/activity-log/activity-log.domain';
import {
  createHistoryScreenMachine,
  emptyHistoryLists,
} from '../../src/history-screen/history-screen';

describe('history refresh', () => {
  it('loads the history again when a refresh comes during a load', async () => {
    const added: ActivityEvent = {
      id: 'pay-rent-added',
      occurredAt: '2026-12-18T14:00:00.000Z',
      itemType: 'task',
      itemId: 'pay-rent',
      eventType: 'added',
      changes: { title: { old: null, new: 'Pay rent' }, steps: { old: null, new: [] } },
    };
    const listActivityLog = vi
      .fn<() => Promise<ActivityEvent[]>>()
      .mockReturnValueOnce(new Promise(() => {}))
      .mockResolvedValueOnce([added]);
    const apis = {
      historyApi: { listActivityLog },
      taskApi: { listTasks: async () => [] },
      routineApi: { listRoutines: async () => [] },
      dayAndTimeApi: { listDayAndTimeHistory: async () => [] },
    };
    const actor = createActor(createHistoryScreenMachine(apis, emptyHistoryLists));
    actor.start();

    actor.send({ type: 'refreshed' });
    await waitFor(actor, snapshot => snapshot.value === 'ready');

    expect(actor.getSnapshot().context.events).toEqual([added]);
    actor.stop();
  });
});
