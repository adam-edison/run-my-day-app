import { DeviceOutboxClient } from '../../../src/device-data/api/device-outbox.client';
import { DeviceStoreClient } from '../../../src/device-data/api/device-store.client';
import type { DeviceDatabase, DeviceStores } from '../../../src/device-data/device-data.domain';
import { DeviceDataFake } from '../../_fakes/device-data/device-data.fake';

export function createOpenDeviceData(database: DeviceDatabase): DeviceDataFake {
  const store = new DeviceStoreClient(database);
  const outbox = new DeviceOutboxClient(database);
  return new OpenDeviceDataFake({ database, store, outbox });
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
