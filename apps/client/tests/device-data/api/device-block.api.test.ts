import { describe, expect, it } from 'vitest';

import { deviceLoad } from '../../../src/device-data/device-data.schema';
import { openDeviceBlocks } from '../../_fixtures/device-data/device-blocks';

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
const tidyView = {
  id: 'c1b2c3d4-0000-4000-8000-000000000001',
  createdAt: '2026-12-27T08:00:00.000Z',
  name: 'Tidy',
  filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
  sorts: [],
  manualOrder: [],
  limit: null,
};
const readingView = {
  ...tidyView,
  id: 'c1b2c3d4-0000-4000-8000-000000000002',
  name: 'Reading',
};
const tidyEntry = {
  id: 'a1b2c3d4-0000-4000-8000-000000000001',
  taskViewId: tidyView.id,
};
const readingEntry = {
  id: 'a1b2c3d4-0000-4000-8000-000000000002',
  taskViewId: readingView.id,
};

describe('device blocks on SQLite', () => {
  it('saves a new block on the device with a trimmed name, and queues its creation', async () => {
    const { client, outbox, queueChange } = await openDeviceBlocks();
    const { signal } = new AbortController();

    const created = await client.createBlock({ name: ' Morning ', operationId: morningId });

    expect(created).toEqual({ type: 'created', block: morning });
    await expect(client.listBlocks(signal)).resolves.toEqual([morning]);
    expect(outbox.readQueuedEntries()).toEqual([
      {
        id: morningId,
        change: { type: 'createBlock', request: { name: 'Morning', operationId: morningId } },
      },
    ]);
    expect(queueChange).toHaveBeenCalledTimes(1);
  });

  it('refuses "morning" while "Morning" exists, and queues nothing', async () => {
    const { client, outbox } = await openDeviceBlocks([morning]);

    const created = await client.createBlock({ name: 'morning' });

    expect(created).toEqual({ type: 'rejected', rejection: 'nameTaken', takenName: 'Morning' });
    expect(outbox.readQueuedEntries()).toEqual([]);
  });

  it('saves a buffer, a warning length, and two views in a new order, and reads them back', async () => {
    const { client, outbox } = await openDeviceBlocks([morning], [tidyView, readingView]);
    const { signal } = new AbortController();
    const add = {
      id: morningId,
      bufferMinutes: 5,
      announcesEnd: false,
      warningSeconds: 90,
      entryChanges: { added: [tidyEntry, readingEntry], deletedIds: [] },
    };
    const reorder = {
      id: morningId,
      entryChanges: {
        added: [],
        deletedIds: [],
        order: { ids: [readingEntry.id, tidyEntry.id], isReordered: true },
      },
    };

    await client.saveBlock(add, signal);
    await client.saveBlock(reorder, signal);

    const loaded = await client.getBlock({ id: morningId }, signal);
    expect(loaded).toEqual({
      type: 'loaded',
      block: {
        ...morning,
        bufferMinutes: 5,
        announcesStart: true,
        announcesOverbooked: true,
        announcesWarning: true,
        announcesEnd: false,
        warningSeconds: 90,
        entries: [readingEntry, tidyEntry],
      },
    });
    expect(outbox.readQueuedEntries().map(entry => entry.change)).toEqual([
      { type: 'updateBlock', request: add },
      { type: 'updateBlock', request: reorder },
    ]);
  });

  it('archives a block, refuses to change it, and changes it once it is restored', async () => {
    const { client, outbox } = await openDeviceBlocks([morning]);
    const { signal } = new AbortController();

    await client.archiveBlock({ id: morningId }, signal);
    const refused = await client.saveBlock({ id: morningId, bufferMinutes: 5 }, signal);
    await client.restoreBlock({ id: morningId }, signal);
    const saved = await client.saveBlock({ id: morningId, bufferMinutes: 5 }, signal);

    expect(refused).toEqual({ type: 'rejected', rejection: 'blockLocked' });
    expect(saved).toMatchObject({ type: 'saved', block: { bufferMinutes: 5 } });
    expect(outbox.readQueuedEntries().map(entry => entry.change.type)).toEqual([
      'archiveBlock',
      'restoreBlock',
      'updateBlock',
    ]);
  });

  it('refuses to restore a block while another block has its name', async () => {
    const archived = { ...morning, isArchived: true };
    const other = { ...morning, id: '6e9d7c1f-9e4b-4b54-9f3a-1b2a5a8b0d22', name: 'MORNING' };
    const { client, outbox } = await openDeviceBlocks([archived, other]);

    const restored = await client.restoreBlock({ id: morningId }, new AbortController().signal);

    expect(restored).toEqual({ type: 'rejected', rejection: 'nameTaken', takenName: 'MORNING' });
    expect(outbox.readQueuedEntries()).toEqual([]);
  });

  it('takes a deleted view out of the block on the device', async () => {
    const block = { ...morning, entries: [tidyEntry, readingEntry] };
    const { client, taskViewClient } = await openDeviceBlocks([block], [tidyView, readingView]);
    const { signal } = new AbortController();

    await taskViewClient.deleteTaskView({ id: tidyView.id }, signal);

    const blocks = await client.listBlocks(signal);
    expect(blocks.map(saved => saved.entries)).toEqual([[readingEntry]]);
  });

  it('fails to list blocks on a device whose copy is older than blocks', async () => {
    const { client, database } = await openDeviceBlocks();
    const { signal } = new AbortController();
    database.delete(deviceLoad).run();
    database.insert(deviceLoad).values({ id: 1, loadedAt: '2026-12-26T08:00:00.000Z' }).run();

    await expect(client.listBlocks(signal)).rejects.toThrow(
      'This device has no copy of the blocks yet'
    );
  });

  it('keeps the device version of a refused rename when the copy of the server arrives', async () => {
    const { client, store, outbox, serverCopy } = await openDeviceBlocks([morning]);
    const { signal } = new AbortController();
    await client.saveBlock({ id: morningId, name: 'Early' }, signal);
    const [rename] = outbox.readQueuedEntries();
    if (rename !== undefined) {
      outbox.refuseEntry(rename, 'nameTaken');
    }
    const early = { ...morning, id: '6e9d7c1f-9e4b-4b54-9f3a-1b2a5a8b0d22', name: 'EARLY' };

    store.replaceWithServerCopy({ ...serverCopy, blocks: [morning, early] });

    const blocks = await client.listBlocks(signal);
    expect(blocks.map(block => block.name)).toEqual(['Early', 'EARLY']);
  });
});
