import type { OutboxEntry } from '@run-my-day/core/sync';
import { describe, expect, it, vi } from 'vitest';

import { startSyncServer, toError } from '../../_fixtures/device-data/sync-server';

const morningId = '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c';
const morning = {
  id: morningId,
  createdAt: '2026-12-27T08:00:00.000Z',
  name: 'Morning',
  isArchived: false,
  bufferMinutes: 0,
  isRepeating: false,
  entries: [],
};
const renameEntry: OutboxEntry = {
  id: 'a1b2c3d4-0000-4000-8000-000000000001',
  change: { type: 'updateBlock', request: { id: morningId, name: 'Early' } },
};

describe('sync server RPC adapter for blocks', () => {
  it('sends each change to its own address, with a change ID for every change but the creation', async () => {
    const receive = vi.fn();
    const syncServer = await startSyncServer(async (url, body) => {
      receive(url, body);
      return { status: 200, body: { json: morning } };
    });
    const { signal } = new AbortController();
    const request = { id: morningId };

    await syncServer.sendEntry(
      {
        id: morningId,
        change: { type: 'createBlock', request: { name: 'Morning', operationId: morningId } },
      },
      signal
    );
    await syncServer.sendEntry(renameEntry, signal);
    await syncServer.sendEntry(
      { id: 'a1b2c3d4-0000-4000-8000-000000000002', change: { type: 'archiveBlock', request } },
      signal
    );
    await syncServer.sendEntry(
      { id: 'a1b2c3d4-0000-4000-8000-000000000003', change: { type: 'restoreBlock', request } },
      signal
    );

    expect(receive.mock.calls).toEqual([
      ['/rpc/blocks/create', { json: { name: 'Morning', operationId: morningId } }],
      [
        '/rpc/blocks/update',
        {
          json: {
            id: morningId,
            name: 'Early',
            changeId: 'a1b2c3d4-0000-4000-8000-000000000001',
          },
        },
      ],
      [
        '/rpc/blocks/archive',
        { json: { id: morningId, changeId: 'a1b2c3d4-0000-4000-8000-000000000002' } },
      ],
      [
        '/rpc/blocks/restore',
        { json: { id: morningId, changeId: 'a1b2c3d4-0000-4000-8000-000000000003' } },
      ],
    ]);
  });

  it.each([
    { answer: '423 LOCKED', status: 423, code: 'LOCKED', rejection: 'blockLocked' },
    { answer: '409 CONFLICT', status: 409, code: 'CONFLICT', rejection: 'nameTaken' },
  ])('reports $answer as refused with "$rejection"', async ({ status, code, rejection }) => {
    const syncServer = await startSyncServer(async () => toError(status, code));

    const result = await syncServer.sendEntry(renameEntry, new AbortController().signal);

    expect(result).toEqual({ type: 'refused', rejection });
  });
});
