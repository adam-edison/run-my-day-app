import type { OutboxEntry } from '@run-my-day/core/sync';
import { describe, expect, it, vi } from 'vitest';

import { startSyncServer, toError } from '../../_fixtures/device-data/sync-server';

const kitchenId = '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c';
const kitchen = {
  id: kitchenId,
  createdAt: '2026-12-27T08:00:00.000Z',
  name: 'Kitchen',
  isArchived: false,
  order: 'inOrder',
  entries: [],
};
const renameEntry: OutboxEntry = {
  id: 'a1b2c3d4-0000-4000-8000-000000000001',
  change: { type: 'updatePlaylist', request: { id: kitchenId, name: 'Cooking' } },
};

describe('sync server RPC adapter for playlists', () => {
  it('sends each change to its own address, with a change ID for every change but the creation', async () => {
    const receive = vi.fn();
    const syncServer = await startSyncServer(async (url, body) => {
      receive(url, body);
      return { status: 200, body: { json: kitchen } };
    });
    const { signal } = new AbortController();
    const request = { id: kitchenId };

    await syncServer.sendEntry(
      {
        id: kitchenId,
        change: {
          type: 'createPlaylist',
          request: { name: 'Kitchen', operationId: kitchenId },
        },
      },
      signal
    );
    await syncServer.sendEntry(renameEntry, signal);
    await syncServer.sendEntry(
      { id: 'a1b2c3d4-0000-4000-8000-000000000002', change: { type: 'archivePlaylist', request } },
      signal
    );
    await syncServer.sendEntry(
      { id: 'a1b2c3d4-0000-4000-8000-000000000003', change: { type: 'restorePlaylist', request } },
      signal
    );

    expect(receive.mock.calls).toEqual([
      ['/rpc/playlists/create', { json: { name: 'Kitchen', operationId: kitchenId } }],
      [
        '/rpc/playlists/update',
        {
          json: {
            id: kitchenId,
            name: 'Cooking',
            changeId: 'a1b2c3d4-0000-4000-8000-000000000001',
          },
        },
      ],
      [
        '/rpc/playlists/archive',
        { json: { id: kitchenId, changeId: 'a1b2c3d4-0000-4000-8000-000000000002' } },
      ],
      [
        '/rpc/playlists/restore',
        { json: { id: kitchenId, changeId: 'a1b2c3d4-0000-4000-8000-000000000003' } },
      ],
    ]);
  });

  it('reports a change to a playlist that another device archived as refused', async () => {
    const syncServer = await startSyncServer(async () => toError(423, 'LOCKED'));

    const result = await syncServer.sendEntry(renameEntry, new AbortController().signal);

    expect(result).toEqual({ type: 'refused', rejection: 'playlistLocked' });
  });
});
