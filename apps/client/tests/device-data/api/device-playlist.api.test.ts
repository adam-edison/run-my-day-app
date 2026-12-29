import { sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { deviceLoad } from '../../../src/device-data/device-data.schema';
import { openDevicePlaylists } from '../../_fixtures/device-data/device-playlists';

const kitchenId = '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c';
const socksEntry = {
  id: 'a1b2c3d4-0000-4000-8000-000000000001',
  track: {
    title: 'Sunday Socks',
    artist: 'Lumen Trio',
    album: 'Daylight',
    lengthInSeconds: 178.4,
    fileName: 'sunday-socks.mp3',
  },
};
const cupEntry = {
  id: 'a1b2c3d4-0000-4000-8000-000000000002',
  track: {
    title: null,
    artist: null,
    album: null,
    lengthInSeconds: 206,
    fileName: 'second-cup.mp3',
  },
};

describe('device playlists on SQLite', () => {
  it('saves a new playlist on the device with a trimmed name, and queues its creation', async () => {
    const { client, outbox, queueChange } = await openDevicePlaylists();
    const { signal } = new AbortController();

    const created = await client.createPlaylist({ name: ' Kitchen ', operationId: kitchenId });

    const kitchen = {
      id: kitchenId,
      createdAt: '2026-12-27T08:00:00.000Z',
      name: 'Kitchen',
      isArchived: false,
      order: 'inOrder' as const,
      entries: [],
    };
    expect(created).toEqual({ type: 'created', playlist: kitchen });
    await expect(client.listPlaylists(signal)).resolves.toEqual([kitchen]);
    expect(outbox.readQueuedEntries()).toEqual([
      {
        id: kitchenId,
        change: {
          type: 'createPlaylist',
          request: { name: 'Kitchen', operationId: kitchenId },
        },
      },
    ]);
    expect(queueChange).toHaveBeenCalledTimes(1);
  });

  it('refuses a name without text, and saves nothing', async () => {
    const { client, outbox } = await openDevicePlaylists();

    const created = await client.createPlaylist({ name: '   ' });

    expect(created).toEqual({ type: 'rejected', rejection: 'invalidName' });
    expect(outbox.readQueuedEntries()).toEqual([]);
  });

  it('saves added tracks and their new order, reads them back, and queues each change', async () => {
    const { client, outbox } = await openDevicePlaylists();
    const { signal } = new AbortController();
    await client.createPlaylist({ name: 'Kitchen', operationId: kitchenId });
    const add = {
      id: kitchenId,
      entryChanges: { added: [socksEntry, cupEntry], deletedIds: [] },
    };
    const reorder = {
      id: kitchenId,
      entryChanges: {
        added: [],
        deletedIds: [],
        order: { ids: [cupEntry.id, socksEntry.id], isReordered: true },
      },
    };

    await client.savePlaylist(add, signal);
    await client.savePlaylist(reorder, signal);

    const loaded = await client.getPlaylist({ id: kitchenId }, signal);
    expect(loaded).toMatchObject({
      type: 'loaded',
      playlist: { name: 'Kitchen', entries: [cupEntry, socksEntry] },
    });
    expect(outbox.readQueuedEntries().map(entry => entry.change)).toEqual([
      { type: 'createPlaylist', request: { name: 'Kitchen', operationId: kitchenId } },
      { type: 'updatePlaylist', request: add },
      { type: 'updatePlaylist', request: reorder },
    ]);
  });

  it('archives a playlist, refuses to rename it, and renames it once it is restored', async () => {
    const { client, outbox } = await openDevicePlaylists();
    const { signal } = new AbortController();
    await client.createPlaylist({ name: 'Kitchen', operationId: kitchenId });

    await client.archivePlaylist({ id: kitchenId }, signal);
    const refused = await client.savePlaylist({ id: kitchenId, name: 'Cooking' }, signal);
    await client.restorePlaylist({ id: kitchenId }, signal);
    const renamed = await client.savePlaylist({ id: kitchenId, name: 'Cooking' }, signal);

    expect(refused).toEqual({ type: 'rejected', rejection: 'playlistLocked' });
    expect(renamed).toMatchObject({ type: 'saved', playlist: { name: 'Cooking' } });
    expect(outbox.readQueuedEntries().map(entry => entry.change.type)).toEqual([
      'createPlaylist',
      'archivePlaylist',
      'restorePlaylist',
      'updatePlaylist',
    ]);
  });

  it('says that a playlist is not found when the device does not have it', async () => {
    const { client } = await openDevicePlaylists();
    const { signal } = new AbortController();

    const loaded = await client.getPlaylist({ id: kitchenId }, signal);
    const saved = await client.savePlaylist({ id: kitchenId, name: 'Cooking' }, signal);
    const archived = await client.archivePlaylist({ id: kitchenId }, signal);

    const notFound = { type: 'rejected', rejection: 'notFound' };
    expect([loaded, saved, archived]).toEqual([notFound, notFound, notFound]);
  });

  it('fails to list playlists on a device whose copy is older than playlists', async () => {
    const { client, database } = await openDevicePlaylists();
    const { signal } = new AbortController();
    database.delete(deviceLoad).run();
    database.insert(deviceLoad).values({ id: 1, loadedAt: '2026-12-26T08:00:00.000Z' }).run();

    await expect(client.listPlaylists(signal)).rejects.toThrow(
      'This device has no copy of the playlists yet'
    );
  });

  it('reads a playlist that was saved before playlists had an order as in order', async () => {
    const kitchen = {
      id: kitchenId,
      createdAt: '2026-12-27T08:00:00.000Z',
      name: 'Kitchen',
      isArchived: false,
      order: 'shuffle' as const,
      entries: [],
    };
    const { client, database } = await openDevicePlaylists([kitchen]);
    const { signal } = new AbortController();
    database.run(sql`update playlist set playlist = json_remove(playlist, '$.order')`);

    const playlists = await client.listPlaylists(signal);

    expect(playlists).toEqual([{ ...kitchen, order: 'inOrder' }]);
  });

  it('takes the playlists of the server, and keeps the device version of a refused change', async () => {
    const kitchen = {
      id: kitchenId,
      createdAt: '2026-12-27T08:00:00.000Z',
      name: 'Kitchen',
      isArchived: false,
      order: 'inOrder' as const,
      entries: [],
    };
    const { client, store, outbox, emptyCopy } = await openDevicePlaylists([kitchen]);
    const { signal } = new AbortController();
    await client.savePlaylist({ id: kitchenId, name: 'Cooking' }, signal);
    const [rename] = outbox.readQueuedEntries();
    if (rename !== undefined) {
      outbox.refuseEntry(rename, 'playlistLocked');
    }
    const focus = { ...kitchen, id: '6e9d7c1f-9e4b-4b54-9f3a-1b2a5a8b0d22', name: 'Focus' };

    store.replaceWithServerCopy({ ...emptyCopy, playlists: [kitchen, focus] });

    const playlists = await client.listPlaylists(signal);
    expect(playlists.map(playlist => playlist.name)).toEqual(['Cooking', 'Focus']);
  });
});
