import { DeviceOutboxClient } from '../../../src/device-data/api/device-outbox.client';
import { DeviceRunStoreClient } from '../../../src/device-data/api/device-run-store.client';
import { DeviceStoreClient } from '../../../src/device-data/api/device-store.client';
import type {
  DeviceDatabase,
  DeviceLoaderInterface,
  DeviceMomentSource,
  DeviceStores,
} from '../../../src/device-data/device-data.domain';
import type { DeviceDataEvent } from '../../../src/device-data/device-data-event.domain';
import { DeviceTimeZoneFake } from '../../_fakes/day-and-time/device-time-zone.fake';
import { DeviceDataFake } from '../../_fakes/device-data/device-data.fake';

const eventMemory = { blocks: [], toldEventIds: [] };

export const deviceMomentSource: DeviceMomentSource = {
  clock: { now: () => new Date('2026-12-17T08:00:00.000Z') },
  deviceTimeZone: new DeviceTimeZoneFake('America/New_York'),
};

export function createOpenDeviceData(
  database: DeviceDatabase,
  momentSource = deviceMomentSource
): DeviceDataFake {
  const store = new DeviceStoreClient(database, momentSource);
  const outbox = new DeviceOutboxClient(database);
  const runs = new DeviceRunStoreClient(database);
  return new OpenDeviceDataFake({ database, store, outbox, runs });
}

export function createOpenDeviceLoader(
  deviceData: DeviceDataFake,
  queueChange: DeviceLoaderInterface['queueChange'],
  painted: Promise<void> = Promise.resolve()
): DeviceLoaderInterface {
  return {
    whenPainted: () => painted,
    whenSaved: () => Promise.resolve(),
    whenOpen: () => deviceData.whenOpen(),
    whenCopied: () => deviceData.whenOpen(),
    whenLoaded: () => deviceData.whenOpen(),
    refreshRuns: async () => ({ runs: [], background: [], eventMemory, elsewhere: null }),
    queueChange,
    queueRuns: queueChange,
    noticeTakenRuns: () => undefined,
  };
}

export async function openWatchedDevice(database: DeviceDatabase) {
  const deviceData = createOpenDeviceData(database);
  const { store, outbox } = await deviceData.whenOpen();
  const events: DeviceDataEvent[] = [];
  deviceData.subscribe(event => events.push(event));
  const deviceLoader = createOpenDeviceLoader(deviceData, () => deviceData.notify('changeQueued'));
  return { deviceData, deviceLoader, store, outbox, events };
}

class OpenDeviceDataFake extends DeviceDataFake {
  private readonly stores: DeviceStores;

  constructor(stores: DeviceStores) {
    super();
    this.stores = stores;
  }

  override async whenOpen(): Promise<DeviceStores> {
    return this.stores;
  }
}
