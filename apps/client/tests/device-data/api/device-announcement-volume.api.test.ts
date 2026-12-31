import { sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { DeviceAnnouncementVolumeClient } from '../../../src/device-data/api/device-announcement-volume.client';
import { PersonalDeviceDataFake } from '../../_fakes/device-data/personal-device-data.fake';
import { openDeviceAnnouncementVolume } from '../../_fixtures/device-data/device-announcement-volume';
import {
  createDeviceDatabase,
  migrateDeviceDatabase,
  openDeviceDatabase,
} from '../../_fixtures/device-data/device-database';
import { openDeviceDefaultSound } from '../../_fixtures/device-data/device-default-sound';
import { emptyCopy } from '../../_fixtures/device-data/empty-copy';
import {
  createOpenDeviceData,
  createOpenDeviceLoader,
} from '../../_fixtures/device-data/open-device-data';

const migrationCountWithSharedVolume = 28;

describe('the volumes of the announcements on SQLite', () => {
  it('are 100% until you change them', async () => {
    const { client } = await openDeviceAnnouncementVolume(await openDeviceDatabase());

    expect(await client.readVolumes()).toEqual({ voice: 100, defaultSound: 100 });
  });

  it('are two separate settings that stay on the device, and are never sent to the server', async () => {
    const database = await openDeviceDatabase();
    const { client, events } = await openDeviceAnnouncementVolume(database);

    await client.saveVolumes({ voice: 60 });
    await client.saveVolumes({ defaultSound: 30 });
    const reopened = await openDeviceAnnouncementVolume(database);

    expect(await reopened.client.readVolumes()).toEqual({ voice: 60, defaultSound: 30 });
    expect(reopened.outbox.readQueuedEntries()).toEqual([]);
    expect(events).toEqual(['volumeChanged', 'volumeChanged']);
  });

  it('stay as they are when the server sends its newest data', async () => {
    const { client, store } = await openDeviceAnnouncementVolume(await openDeviceDatabase());
    await client.saveVolumes({ voice: 0, defaultSound: 45 });

    store.replaceWithServerCopy({
      ...emptyCopy,
      defaultSound: { sound: 'toast' },
      loadedAt: '2026-12-31T08:00:00.000Z',
    });

    expect(await client.readVolumes()).toEqual({ voice: 0, defaultSound: 45 });
  });

  it('are 60% and 30% on the phone, and stay 100% on the laptop', async () => {
    const { client: phone } = await openDeviceAnnouncementVolume(await openDeviceDatabase());
    const { client: laptop } = await openDeviceAnnouncementVolume(await openDeviceDatabase());

    await phone.saveVolumes({ voice: 60 });
    await phone.saveVolumes({ defaultSound: 30 });

    expect(await phone.readVolumes()).toEqual({ voice: 60, defaultSound: 30 });
    expect(await laptop.readVolumes()).toEqual({ voice: 100, defaultSound: 100 });
  });

  it('are separate for each user of the device', async () => {
    const deviceData = new PersonalDeviceDataFake({
      ada: createOpenDeviceData(await openDeviceDatabase()),
      grace: createOpenDeviceData(await openDeviceDatabase()),
    });
    const deviceLoader = createOpenDeviceLoader(deviceData, () => undefined);
    const client = new DeviceAnnouncementVolumeClient({ deviceData, deviceLoader });
    await deviceData.openFor('ada');
    await client.saveVolumes({ voice: 20 });

    await deviceData.openFor('grace');
    const volumesOfGrace = await client.readVolumes();
    await deviceData.openFor('ada');

    expect(volumesOfGrace).toEqual({ voice: 100, defaultSound: 100 });
    expect(await client.readVolumes()).toEqual({ voice: 20, defaultSound: 100 });
  });

  it('shows 100% for a volume that the device cannot read, and keeps the other one', async () => {
    const database = await openDeviceDatabase();
    const { client } = await openDeviceAnnouncementVolume(database);
    await client.saveVolumes({ defaultSound: 30 });

    database.run(sql`update announcement_volume set voice = 'loud'`);

    expect(await client.readVolumes()).toEqual({ voice: 100, defaultSound: 30 });
  });
});

describe('device data of an older version of the app that shares the volume of the default sound', () => {
  it('keeps the picked sound and its volume, and starts the voice at 100%', async () => {
    const database = createDeviceDatabase();
    await migrateDeviceDatabase(database, migrationCountWithSharedVolume);
    const settings = JSON.stringify({ sound: 'magic', volume: 30 });
    database.run(sql`insert into default_sound (settings) values (${settings})`);

    await migrateDeviceDatabase(database);
    const { client: volumes } = await openDeviceAnnouncementVolume(database);
    const { client: defaultSound } = await openDeviceDefaultSound(database);

    expect(await volumes.readVolumes()).toEqual({ voice: 100, defaultSound: 30 });
    expect(await defaultSound.readChoice()).toEqual({ sound: 'magic', ownSound: null });
  });

  it('takes a volume that still waits off the list of changes to send, and keeps the other changes', async () => {
    const database = createDeviceDatabase();
    await migrateDeviceDatabase(database, migrationCountWithSharedVolume);
    const volume = JSON.stringify({ type: 'saveDefaultSound', request: { volume: 0 } });
    const sound = JSON.stringify({ type: 'saveDefaultSound', request: { sound: 'toast' } });
    database.run(
      sql`insert into outbox_entry (id, change) values ('volume', ${volume}), ('sound', ${sound})`
    );

    await migrateDeviceDatabase(database);
    const { outbox } = await openDeviceAnnouncementVolume(database);

    expect(outbox.readQueuedEntries()).toEqual([
      { id: 'sound', change: { type: 'saveDefaultSound', request: { sound: 'toast' } } },
    ]);
  });

  it('starts both volumes at 100% when the device never loaded the settings', async () => {
    const database = createDeviceDatabase();
    await migrateDeviceDatabase(database, migrationCountWithSharedVolume);

    await migrateDeviceDatabase(database);
    const { client } = await openDeviceAnnouncementVolume(database);

    expect(await client.readVolumes()).toEqual({ voice: 100, defaultSound: 100 });
  });
});
