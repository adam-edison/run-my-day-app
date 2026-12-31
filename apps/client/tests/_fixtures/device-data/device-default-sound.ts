import type { DefaultSoundSettings } from '@run-my-day/core/announcement';

import { DeviceDefaultSoundClient } from '../../../src/device-data/api/device-default-sound.client';
import type { DeviceDatabase } from '../../../src/device-data/device-data.domain';
import type { DeviceDataEvent } from '../../../src/device-data/device-data-event.domain';
import { IdClientFake } from '../../_fakes/id/id-client.fake';
import { emptyCopy } from './empty-copy';
import { createOpenDeviceData, createOpenDeviceLoader } from './open-device-data';

export async function openDeviceDefaultSound(database: DeviceDatabase) {
  const deviceData = createOpenDeviceData(database);
  const { store, outbox } = await deviceData.whenOpen();
  const events: DeviceDataEvent[] = [];
  deviceData.subscribe(event => events.push(event));
  const deviceLoader = createOpenDeviceLoader(deviceData, () => deviceData.notify('changeQueued'));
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
