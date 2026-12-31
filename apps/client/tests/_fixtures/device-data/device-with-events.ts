import type { DeviceDatabase } from '../../../src/device-data/device-data.domain';
import type { DeviceDataEvent } from '../../../src/device-data/device-data-event.domain';
import { createOpenDeviceData, createOpenDeviceLoader } from './open-device-data';

export async function openDeviceWithEvents(database: DeviceDatabase) {
  const deviceData = createOpenDeviceData(database);
  const { store, outbox } = await deviceData.whenOpen();
  const events: DeviceDataEvent[] = [];
  deviceData.subscribe(event => events.push(event));
  const deviceLoader = createOpenDeviceLoader(deviceData, () => deviceData.notify('changeQueued'));
  return { deviceData, deviceLoader, store, outbox, events };
}
