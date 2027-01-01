import type { OutboxEntry } from '@run-my-day/core/sync';
import { describe, expect, it, vi } from 'vitest';

import { startSyncServer, toError } from '../../_fixtures/device-data/sync-server';

const whistleId = 'c1b2c3d4-0000-4000-8000-000000000001';
const entryId = 'a1b2c3d4-0000-4000-8000-000000000001';
const renameEntry: OutboxEntry = {
  id: entryId,
  change: { type: 'renameOwnSound', request: { id: whistleId, name: 'Coach' } },
};

describe('sync server RPC adapter for your own sounds', () => {
  it('sends a new name with its outbox entry ID as the change ID', async () => {
    const receive = vi.fn();
    const syncServer = await startSyncServer(async (url, body) => {
      receive(url, body);
      return { status: 200, body: { json: {} } };
    });

    const result = await syncServer.sendEntry(renameEntry, new AbortController().signal);

    expect(result).toEqual({ type: 'sent' });
    expect(receive).toHaveBeenCalledWith('/rpc/ownSounds/rename', {
      json: { id: whistleId, name: 'Coach', changeId: entryId },
    });
  });

  it('drops the new name of a sound that another device removed', async () => {
    const syncServer = await startSyncServer(async () => toError(404, 'NOT_FOUND'));

    const result = await syncServer.sendEntry(renameEntry, new AbortController().signal);

    expect(result).toEqual({ type: 'sent' });
  });
});
