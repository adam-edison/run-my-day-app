import { describe, expect, it } from 'vitest';

import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import { openDeviceDefaultSound, toBytes } from '../../_fixtures/device-data/device-default-sound';

const doorbell = { name: 'Doorbell.mp3', milliseconds: 6000, bytes: toBytes([1, 2, 3]) };
const gong = { name: 'Gong.wav', milliseconds: 900, bytes: toBytes([9, 8]) };

describe('the default sound on SQLite', () => {
  it('starts with Correct at 100%, and no sound of your own', async () => {
    const { client } = await openDeviceDefaultSound(await openDeviceDatabase());

    expect(await client.readChoice()).toEqual({ sound: 'correct', volume: 100, ownSound: null });
  });

  it('keeps the picked sound and the volume without a connection, and waits to send each', async () => {
    const database = await openDeviceDatabase();
    const { client } = await openDeviceDefaultSound(database);

    await client.pickSound('magic');
    await client.saveVolume(40);
    const reopened = await openDeviceDefaultSound(database);

    expect(await reopened.client.readChoice()).toMatchObject({ sound: 'magic', volume: 40 });
    expect(reopened.outbox.readQueuedEntries().map(({ change }) => change)).toEqual([
      { type: 'saveDefaultSound', request: { sound: 'magic' } },
      { type: 'saveDefaultSound', request: { volume: 40 } },
    ]);
  });

  it('plays a sound file of your own, keeps its copy, and sends nothing to the server', async () => {
    const database = await openDeviceDatabase();
    const { client, events } = await openDeviceDefaultSound(database);

    await client.saveOwnSound(doorbell);
    const reopened = await openDeviceDefaultSound(database);
    const { ownSound } = await reopened.client.readChoice();
    const bytes = await reopened.client.readOwnSound(ownSound?.id ?? '');

    expect(ownSound).toMatchObject({ name: 'Doorbell.mp3', milliseconds: 6000, isUsed: true });
    expect([...new Uint8Array(bytes ?? new ArrayBuffer())]).toEqual([1, 2, 3]);
    expect(events).toEqual(['ownSoundChanged']);
    expect(reopened.outbox.readQueuedEntries()).toEqual([]);
  });

  it('reads a sound of 6 seconds in parts that fit into the 1,000,000 characters of the browser database', async () => {
    const readSizes: number[] = [];
    const database = await openDeviceDatabase((_sql, _rowCount, characters) =>
      readSizes.push(characters)
    );
    const { client } = await openDeviceDefaultSound(database);
    const values = Array.from({ length: 576_044 }, (_, index) => index % 251);
    await client.saveOwnSound({ ...doorbell, bytes: toBytes(values) });

    const { ownSound } = await client.readChoice();
    const bytes = await client.readOwnSound(ownSound?.id ?? '');

    expect(Buffer.from(bytes ?? new ArrayBuffer()).equals(Buffer.from(values))).toBe(true);
    expect(Math.max(...readSizes)).toBeLessThan(1_000_000);
  });

  it('replaces the sound of your own with a new file', async () => {
    const { client } = await openDeviceDefaultSound(await openDeviceDatabase());
    await client.saveOwnSound(doorbell);
    const { ownSound: before } = await client.readChoice();

    await client.saveOwnSound(gong);

    const { ownSound: after } = await client.readChoice();
    const bytes = await client.readOwnSound(after?.id ?? '');
    expect(after).toMatchObject({ name: 'Gong.wav', milliseconds: 900, isUsed: true });
    expect([...new Uint8Array(bytes ?? new ArrayBuffer())]).toEqual([9, 8]);
    expect(await client.readOwnSound(before?.id ?? '')).toBeNull();
  });

  it('plays the sound picked from the ten when the device lost its copy of your own sound', async () => {
    const { client: before } = await openDeviceDefaultSound(await openDeviceDatabase());
    await before.saveOwnSound(doorbell);
    const { client, receiveCopy } = await openDeviceDefaultSound(await openDeviceDatabase());

    receiveCopy({ sound: 'magic', volume: 60 });

    expect(await client.readChoice()).toEqual({ sound: 'magic', volume: 60, ownSound: null });
  });

  it('keeps your own sound in the list when you pick one of the ten, so that you can pick it again', async () => {
    const { client } = await openDeviceDefaultSound(await openDeviceDatabase());
    await client.saveOwnSound(doorbell);

    await client.pickSound('phone');
    const afterPhone = await client.readChoice();
    await client.pickOwnSound();
    const afterOwn = await client.readChoice();

    expect(afterPhone).toMatchObject({ sound: 'phone', ownSound: { isUsed: false } });
    expect(afterOwn).toMatchObject({ sound: 'phone', ownSound: { isUsed: true } });
  });

  it('keeps playing your own sound when you change the volume', async () => {
    const { client } = await openDeviceDefaultSound(await openDeviceDatabase());
    await client.saveOwnSound(doorbell);

    await client.saveVolume(20);

    expect(await client.readChoice()).toMatchObject({ volume: 20, ownSound: { isUsed: true } });
  });

  it('keeps playing your own sound when another device picks one of the ten', async () => {
    const { client, receiveCopy } = await openDeviceDefaultSound(await openDeviceDatabase());
    await client.saveOwnSound(doorbell);

    receiveCopy({ sound: 'toast', volume: 70 });

    expect(await client.readChoice()).toMatchObject({
      sound: 'toast',
      volume: 70,
      ownSound: { name: 'Doorbell.mp3', isUsed: true },
    });
  });
});
