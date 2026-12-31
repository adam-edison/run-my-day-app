import type { OutboxEntry } from '@run-my-day/core/sync';
import { describe, expect, it, vi } from 'vitest';

import { startSyncServer, toError } from '../../_fixtures/device-data/sync-server';

const viewId = '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c';
const taskId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
const orderEntry: OutboxEntry = {
  id: 'a1b2c3d4-0000-4000-8000-000000000001',
  change: { type: 'saveManualOrder', request: { id: viewId, taskIds: [taskId] } },
};

describe('sync server RPC adapter for task views', () => {
  it('sends a manual order with its outbox entry ID as the change ID', async () => {
    const receive = vi.fn();
    const view = {
      id: viewId,
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Errands',
      filter: { type: 'group', match: 'all', conditions: [] },
      sorts: [],
      manualOrder: [taskId],
      limit: null,
    };
    const syncServer = await startSyncServer(async (url, body) => {
      receive(url, body);
      return { status: 200, body: { json: view } };
    });

    const result = await syncServer.sendEntry(orderEntry, new AbortController().signal);

    expect(result).toEqual({ type: 'sent' });
    expect(receive).toHaveBeenCalledWith('/rpc/taskViews/saveManualOrder', {
      json: { id: viewId, taskIds: [taskId], changeId: 'a1b2c3d4-0000-4000-8000-000000000001' },
    });
  });

  it('counts a change to a view that was deleted on another device as sent', async () => {
    const syncServer = await startSyncServer(async () => toError(404, 'NOT_FOUND'));

    const result = await syncServer.sendEntry(orderEntry, new AbortController().signal);

    expect(result).toEqual({ type: 'sent' });
  });

  it('reports a manual order that the server does not accept as refused', async () => {
    const syncServer = await startSyncServer(async () => toError(400, 'BAD_REQUEST'));

    const result = await syncServer.sendEntry(orderEntry, new AbortController().signal);

    expect(result).toEqual({ type: 'refused', rejection: 'invalid' });
  });
});
