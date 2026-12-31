import type { DefaultSoundSettings } from '@run-my-day/core/announcement';

import { DeviceDefaultSoundClient } from '../../../src/device-data/api/device-default-sound.client';
import type { DeviceDatabase } from '../../../src/device-data/device-data.domain';
import { IdClientFake } from '../../_fakes/id/id-client.fake';
import { emptyCopy } from './empty-copy';
import { openDeviceWithEvents } from './device-with-events';

export async function openDeviceDefaultSound(database: DeviceDatabase) {
  const { deviceData, deviceLoader, store, outbox, events } = await openDeviceWithEvents(database);
  const client = new DeviceDefaultSoundClient({
    deviceData,
    deviceLoader,
    ids: new IdClientFake(),
  });
  return {
    client,
    outbox,
    events,
    receiveCopy: (defaultSound: DefaultSoundSettings) =>
      store.replaceWithServerCopy({
        ...emptyCopy,
        defaultSound,
        loadedAt: '2026-12-31T08:00:00.000Z',
      }),
  };
}

export function toBytes(values: number[]): ArrayBuffer {
  return new Uint8Array(values).buffer;
}
