import type { OutboxEntry } from '@run-my-day/core/sync';
import { describe, expect, it, vi } from 'vitest';

import { startSyncServer, toError } from '../../_fixtures/device-data/sync-server';

const entry: OutboxEntry = {
  id: 'c1b2c3d4-0000-4000-8000-000000000004',
  change: { type: 'saveDefaultSound', request: { sound: 'magic' } },
};

describe('sync server RPC adapter for the default sound', () => {
  it('sends only the picked sound, with the ID of the change', async () => {
    const receive = vi.fn();
    const syncServer = await startSyncServer(async (url, body) => {
      receive(url, body);
      return { status: 200, body: { json: {} } };
    });

    const result = await syncServer.sendEntry(entry, new AbortController().signal);

    expect(result).toEqual({ type: 'sent' });
    expect(receive.mock.calls).toEqual([
      [
        '/rpc/defaultSound/save',
        { json: { sound: 'magic', changeId: 'c1b2c3d4-0000-4000-8000-000000000004' } },
      ],
    ]);
  });

  it.each([
    [400, 'BAD_REQUEST', { type: 'refused', rejection: 'invalidSound' }],
    [401, 'UNAUTHORIZED', { type: 'sessionRejected' }],
  ])('turns the answer %i %s into %o', async (status, code, expected) => {
    const syncServer = await startSyncServer(async () => toError(status, code));

    const result = await syncServer.sendEntry(entry, new AbortController().signal);

    expect(result).toEqual(expected);
  });
});
