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
      groups: [],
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

const runRecord = {
  runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a',
  routineId: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d',
  routineName: 'Morning routine',
};
const runStartEntry: OutboxEntry = {
  id: 'a1b2c3d4-0000-4000-8000-000000000003',
  change: {
    type: 'recordRunStart',
    request: { ...runRecord, startedAt: '2026-12-16T07:00:00.000Z' },
  },
};
const runEndEntry: OutboxEntry = {
  id: 'a1b2c3d4-0000-4000-8000-000000000004',
  change: {
    type: 'recordRunEnd',
    request: {
      ...runRecord,
      endedAt: '2026-12-16T07:05:00.000Z',
      outcome: 'complete',
      stepRuns: [],
      pauseChanges: [],
      extensions: [],
    },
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
        completionCount: 0,
        status: 'ready',
        priority: 'none',
        notes: '',
        due: null,
        repeat: null,
        title: 'Vitamins',
        groups: [],
        steps: [
          {
            id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
            title: 'Vitamins',
            estimateSeconds: 60,
            loopCount: 1,
            waitForDone: false,
            groupId: null,
            status: 'ready',
            timeSpentSeconds: null,
            finishedRounds: 0,
            finishedLoops: 0,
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

  it('sends a run start as it was recorded, without a change ID', async () => {
    const receive = vi.fn();
    const syncServer = await startSyncServer(async (url, body) => {
      receive(url, body);
      return { status: 200, body: { json: {} } };
    });

    const result = await syncServer.sendEntry(runStartEntry, new AbortController().signal);

    expect(result).toEqual({ type: 'copyCurrent' });
    expect(receive).toHaveBeenCalledWith('/rpc/activityLog/recordRunStart', {
      json: runStartEntry.change.request,
    });
  });

  it('reports a rejected session for a run end without refusing it', async () => {
    const syncServer = await startSyncServer(async () => toError(401, 'UNAUTHORIZED'));

    const result = await syncServer.sendEntry(runEndEntry, new AbortController().signal);

    expect(result).toEqual({ type: 'sessionRejected' });
  });
});
