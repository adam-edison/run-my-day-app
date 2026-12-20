import type { OutboxEntry } from '@run-my-day/core/sync';
import { describe, expect, it, vi } from 'vitest';

import { startSyncServer, toError } from '../../_fixtures/device-data/sync-server';

const taskId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
const saveEntry: OutboxEntry = {
  id: 'a1b2c3d4-0000-4000-8000-000000000001',
  change: {
    type: 'updateTask',
    request: {
      id: taskId,
      title: 'Vitamins',
      priority: 'none',
      notes: '',
      steps: [],
      due: null,
      repeat: null,
      editEventId: null,
    },
  },
};
const stepDoneEntry: OutboxEntry = {
  id: 'a1b2c3d4-0000-4000-8000-000000000002',
  change: {
    type: 'markStepDone',
    request: { id: taskId, stepId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', timeSpentSeconds: 300 },
  },
};
const stepInterruptEntry: OutboxEntry = {
  id: 'a1b2c3d4-0000-4000-8000-000000000003',
  change: {
    type: 'interruptStep',
    request: { id: taskId, stepId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', timeSpentSeconds: 180 },
  },
};

describe('sync server RPC adapter', () => {
  it('sends a change with its outbox entry ID as the change ID', async () => {
    const receive = vi.fn();
    const syncServer = await startSyncServer(async (url, body) => {
      receive(url, body);
      const task = {
        id: taskId,
        createdAt: '2026-12-10T10:00:00.000Z',
        lastCompletedAt: null,
        status: 'ready',
        priority: 'none',
        notes: '',
        due: null,
        repeat: null,
        title: 'Vitamins',
        steps: [
          {
            id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
            title: 'Vitamins',
            estimateSeconds: 60,
            loopCount: 1,
            waitForDone: false,
            status: 'ready',
            timeSpentSeconds: null,
          },
        ],
      };
      return { status: 200, body: { json: { task, editEventId: null } } };
    });

    const result = await syncServer.sendEntry(saveEntry, new AbortController().signal);

    expect(result).toEqual({ type: 'sent' });
    expect(receive).toHaveBeenCalledWith(
      '/rpc/tasks/update',
      expect.objectContaining({
        json: expect.objectContaining({ id: taskId, changeId: saveEntry.id }),
      })
    );
  });

  it('reports a rejected session without refusing the change', async () => {
    const syncServer = await startSyncServer(async () => toError(401, 'UNAUTHORIZED'));

    const result = await syncServer.sendEntry(saveEntry, new AbortController().signal);

    expect(result).toEqual({ type: 'sessionRejected' });
  });

  it('reports the refusal of a save the server does not accept', async () => {
    const syncServer = await startSyncServer(async () => toError(412, 'PRECONDITION_FAILED'));

    const result = await syncServer.sendEntry(saveEntry, new AbortController().signal);

    expect(result).toEqual({ type: 'refused', rejection: 'endCountBelowCompletions' });
  });

  it('counts a step done that the server already has as sent', async () => {
    const syncServer = await startSyncServer(async () => toError(409, 'CONFLICT'));

    const result = await syncServer.sendEntry(stepDoneEntry, new AbortController().signal);

    expect(result).toEqual({ type: 'sent' });
  });

  it('counts an interrupted step that another device marked done as sent, so the done step stays', async () => {
    const syncServer = await startSyncServer(async () => toError(409, 'CONFLICT'));

    const result = await syncServer.sendEntry(stepInterruptEntry, new AbortController().signal);

    expect(result).toEqual({ type: 'sent' });
  });
});
