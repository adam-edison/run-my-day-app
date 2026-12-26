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

  async whenCopied(): Promise<DeviceStores> {
    const stores = await this.deviceData.whenOpen();

    if (!stores.store.hasLoaded() || !stores.store.hasTasks()) {
      return this.whenLoaded();
    }

    void this.startRefresh().catch(() => undefined);
    return stores;
  }

  async whenLoaded(): Promise<DeviceStores> {
    const stores = await this.deviceData.whenOpen();

    try {
      await this.startRefresh();
    } catch (error) {
      this.keepLastLoad(stores, error);
    }

    return stores;
  }

  queueChange(): void {
    this.deviceData.notify('changeQueued');
  }

  private startRefresh(): Promise<void> {
    this.sessionRefresh ??= this.syncServer.refresh(new AbortController().signal);
    return this.sessionRefresh;
  }

  private keepLastLoad({ store }: DeviceStores, error: unknown): void {
    if (!store.hasLoaded()) {
      this.sessionRefresh = null;
      throw error;
    }
  }
}
