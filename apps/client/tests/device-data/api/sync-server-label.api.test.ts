import type { OutboxEntry } from '@run-my-day/core/sync';
import { describe, expect, it, vi } from 'vitest';

import { startSyncServer, toError } from '../../_fixtures/device-data/sync-server';

const homeId = 'c1b2c3d4-0000-4000-8000-000000000001';
const workId = 'c1b2c3d4-0000-4000-8000-000000000002';
const moveEntry: OutboxEntry = {
  id: 'a1b2c3d4-0000-4000-8000-000000000001',
  change: { type: 'moveLabel', request: { id: workId, parentId: homeId, afterId: null } },
};

describe('sync server RPC adapter for categories and tags', () => {
  it('sends a move with its outbox entry ID as the change ID', async () => {
    const receive = vi.fn();
    const syncServer = await startSyncServer(async (url, body) => {
      receive(url, body);
      return { status: 200, body: { json: {} } };
    });

    const result = await syncServer.sendEntry(moveEntry, new AbortController().signal);

    expect(result).toEqual({ type: 'sent' });
    expect(receive).toHaveBeenCalledWith('/rpc/labels/move', {
      json: { id: workId, parentId: homeId, afterId: null, changeId: moveEntry.id },
    });
  });

  it.each([
    [404, 'NOT_FOUND'],
    [409, 'CONFLICT'],
  ])('drops a move that the server refuses with %i %s', async (status, code) => {
    const syncServer = await startSyncServer(async () => toError(status, code));

    const result = await syncServer.sendEntry(moveEntry, new AbortController().signal);

    expect(result).toEqual({ type: 'sent' });
  });
});
