import { describe, expect, it } from 'vitest';

import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import { toBytes } from '../../_fixtures/device-data/device-default-sound';
import { openDeviceOwnSounds, toSoundingTask } from '../../_fixtures/device-data/device-own-sounds';

const whistleId = 'c1b2c3d4-0000-4000-8000-000000000011';
const bellId = 'c1b2c3d4-0000-4000-8000-000000000012';
const createdAt = '2026-12-30T08:00:00.000Z';
const whistle = { id: whistleId, createdAt, name: 'Whistle' };
const bell = { id: bellId, createdAt, name: 'Boxing bell' };
const whistleFile = { milliseconds: 900, bytes: toBytes([1, 2, 3]) };

describe('your own sounds on SQLite', () => {
  it('names a new sound after its file, keeps a copy of the file, and queues only the name', async () => {
    const database = await openDeviceDatabase();
    const { client, outbox, receiveCopy } = await openDeviceOwnSounds(database);
    receiveCopy([bell]);
    const { signal } = new AbortController();

    const added = await client.addOwnSound({ ...whistleFile, name: 'Whistle.mp3' }, signal);

    const id = added.type === 'saved' ? added.ownSound.id : '';
    const reopened = await openDeviceOwnSounds(database);
    const bytes = await reopened.client.readSoundFile(id);
    expect(await reopened.client.listOwnSounds(signal)).toEqual([
      { ...bell, fileMilliseconds: null },
      { id, createdAt: '2026-12-31T08:00:00.000Z', name: 'Whistle', fileMilliseconds: 900 },
    ]);
    expect([...new Uint8Array(bytes ?? new ArrayBuffer())]).toEqual([1, 2, 3]);
    expect(outbox.readQueuedEntries()).toEqual([
      { id, change: { type: 'createOwnSound', request: { name: 'Whistle', operationId: id } } },
    ]);
  });

  it('replaces only the copy on this device when you choose another file', async () => {
    const { client, outbox, events, receiveCopy } = await openDeviceOwnSounds(
      await openDeviceDatabase()
    );
    receiveCopy([whistle]);
    const { signal } = new AbortController();
    await client.saveSoundFile(whistleId, whistleFile);

    await client.saveSoundFile(whistleId, { milliseconds: 400, bytes: toBytes([9, 8]) });

    const bytes = await client.readSoundFile(whistleId);
    expect(await client.listOwnSounds(signal)).toEqual([{ ...whistle, fileMilliseconds: 400 }]);
    expect([...new Uint8Array(bytes ?? new ArrayBuffer())]).toEqual([9, 8]);
    expect(outbox.readQueuedEntries()).toEqual([]);
    expect(events).toEqual(['ownSoundChanged', 'ownSoundChanged']);
  });

  it('keeps the file of a sound that you rename, and puts the list in the order of the names', async () => {
    const { client, outbox, receiveCopy } = await openDeviceOwnSounds(await openDeviceDatabase());
    receiveCopy([bell, whistle]);
    const { signal } = new AbortController();
    await client.saveSoundFile(whistleId, whistleFile);

    await client.renameOwnSound({ id: whistleId, name: ' Alarm ' }, signal);
    const blank = await client.renameOwnSound({ id: bellId, name: '  ' }, signal);

    expect(blank).toEqual({ type: 'rejected', rejection: 'invalidName' });
    expect(await client.listOwnSounds(signal)).toEqual([
      { ...whistle, name: 'Alarm', fileMilliseconds: 900 },
      { ...bell, fileMilliseconds: null },
    ]);
    expect(outbox.readQueuedEntries().map(({ change }) => change)).toEqual([
      { type: 'renameOwnSound', request: { id: whistleId, name: 'Alarm' } },
    ]);
  });

  it('removes a sound with its file, and takes it from each step that plays it', async () => {
    const { client, outbox, readStartSounds, receiveCopy } = await openDeviceOwnSounds(
      await openDeviceDatabase()
    );
    const buzz = { id: 'buzz', type: 'vibration' as const };
    const first = { id: 'first', type: 'ownSound' as const, ownSoundId: whistleId };
    const second = { ...first, id: 'second' };
    const ring = { id: 'ring', type: 'ownSound' as const, ownSoundId: bellId };
    receiveCopy([bell, whistle], [toSoundingTask([[first, buzz, second], [ring], [first]])]);
    const { signal } = new AbortController();
    await client.saveSoundFile(whistleId, whistleFile);

    const stepCount = await client.countSteps(whistleId);
    await client.removeOwnSound(whistleId, signal);

    expect(stepCount).toBe(2);
    expect(readStartSounds()).toEqual([[[buzz], [ring], []]]);
    expect(await client.readSoundFile(whistleId)).toBeNull();
    expect(await client.listOwnSounds(signal)).toEqual([{ ...bell, fileMilliseconds: null }]);
    expect(outbox.readQueuedEntries().map(({ change }) => change)).toEqual([
      { type: 'deleteOwnSound', request: { id: whistleId } },
    ]);
  });

  it('deletes the copy of a file whose sound another device removed', async () => {
    const { client, receiveCopy } = await openDeviceOwnSounds(await openDeviceDatabase());
    receiveCopy([bell, whistle]);
    await client.saveSoundFile(whistleId, whistleFile);
    await client.saveSoundFile(bellId, { milliseconds: 500, bytes: toBytes([7]) });

    receiveCopy([bell]);

    const { signal } = new AbortController();
    expect(await client.readSoundFile(whistleId)).toBeNull();
    expect(await client.listOwnSounds(signal)).toEqual([{ ...bell, fileMilliseconds: 500 }]);
  });

  it('reads a sound of 6 seconds in parts that fit into the 1,000,000 characters of the browser database', async () => {
    const readSizes: number[] = [];
    const database = await openDeviceDatabase((_sql, _rowCount, characters) =>
      readSizes.push(characters)
    );
    const { client, receiveCopy } = await openDeviceOwnSounds(database);
    receiveCopy([whistle]);
    const values = Array.from({ length: 576_044 }, (_, index) => index % 251);
    await client.saveSoundFile(whistleId, { milliseconds: 6000, bytes: toBytes(values) });

    const bytes = await client.readSoundFile(whistleId);

    expect(Buffer.from(bytes ?? new ArrayBuffer()).equals(Buffer.from(values))).toBe(true);
    expect(Math.max(...readSizes)).toBeLessThan(1_000_000);
  });
});
