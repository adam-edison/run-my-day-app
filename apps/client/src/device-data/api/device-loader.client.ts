import type { SyncServerInterface } from '@run-my-day/core/sync';

import type {
  DeviceDataInterface,
  DeviceLoaderInterface,
  DeviceStores,
} from '../device-data.domain';

export class DeviceLoaderClient implements DeviceLoaderInterface {
  private readonly deviceData: DeviceDataInterface;
  private readonly syncServer: SyncServerInterface;
  private sessionRefresh: Promise<void> | null = null;

  constructor(deviceData: DeviceDataInterface, syncServer: SyncServerInterface) {
    this.deviceData = deviceData;
    this.syncServer = syncServer;
  }

  whenOpen(): Promise<DeviceStores> {
    return this.deviceData.whenOpen();
  }

  async whenLoaded(): Promise<DeviceStores> {
    const stores = await this.deviceData.whenOpen();
    this.sessionRefresh ??= this.syncServer.refresh(new AbortController().signal);

    try {
      await this.sessionRefresh;
    } catch (error) {
      this.keepLastLoad(stores, error);
    }

    return stores;
  }

  queueChange(): void {
    this.deviceData.notify('changeQueued');
  }

  private keepLastLoad({ store }: DeviceStores, error: unknown): void {
    if (!store.hasLoaded()) {
      this.sessionRefresh = null;
      throw error;
    }
  }
}
