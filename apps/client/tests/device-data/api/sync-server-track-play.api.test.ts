import type { OutboxEntry } from '@run-my-day/core/sync';
import { describe, expect, it, vi } from 'vitest';

import { startSyncServer, toError } from '../../_fixtures/device-data/sync-server';

const play = {
  id: 'c1b2c3d4-0000-4000-8000-000000000004',
  playedAt: '2026-12-28T20:00:00.000Z',
  track: {
    title: 'Second Cup',
    artist: 'Lumen Trio',
    album: 'Daylight',
    lengthInSeconds: 206,
    fileName: 'second-cup.mp3',
  },
};
const entry: OutboxEntry = { id: play.id, change: { type: 'recordPlay', request: play } };

describe('sync server RPC adapter for plays', () => {
  it('sends a play with its own ID and no change ID', async () => {
    const receive = vi.fn();
    const syncServer = await startSyncServer(async (url, body) => {
      receive(url, body);
      return { status: 200, body: { json: {} } };
    });

    const result = await syncServer.sendEntry(entry, new AbortController().signal);

    expect(result).toEqual({ type: 'sent' });
    expect(receive.mock.calls).toEqual([['/rpc/trackPlays/record', { json: play }]]);
  });

  it.each([
    [400, 'BAD_REQUEST', { type: 'refused', rejection: 'invalidPlay' }],
    [401, 'UNAUTHORIZED', { type: 'sessionRejected' }],
  ])('turns the answer %i %s into %o', async (status, code, expected) => {
    const syncServer = await startSyncServer(async () => toError(status, code));

    const result = await syncServer.sendEntry(entry, new AbortController().signal);

    expect(result).toEqual(expected);
  });
});
