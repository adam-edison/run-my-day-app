import type { DeviceRuns } from '@run-my-day/core/running-device';
import type { CopyReplacement, SyncServerInterface } from '@run-my-day/core/sync';

import { whenAborted } from '../abort.helpers';
import type {
  DeviceDataInterface,
  DeviceLoaderInterface,
  DeviceStores,
} from '../device-data.domain';
import type { ScreenPaintInterface } from '../screen-paint.domain';

export class DeviceLoaderClient implements DeviceLoaderInterface {
  private readonly deviceData: DeviceDataInterface;
  private readonly syncServer: SyncServerInterface;
  private readonly screenPaint: ScreenPaintInterface;
  private sessionRefresh: { stores: DeviceStores; done: Promise<CopyReplacement> } | null = null;

  constructor(
    deviceData: DeviceDataInterface,
    syncServer: SyncServerInterface,
    screenPaint: ScreenPaintInterface
  ) {
    this.deviceData = deviceData;
    this.syncServer = syncServer;
    this.screenPaint = screenPaint;
  }

  whenPainted(): Promise<void> {
    return this.screenPaint.whenPainted();
  }

  whenSaved(): Promise<void> {
    return this.screenPaint.whenSaved();
  }

  whenOpen(): Promise<DeviceStores> {
    return this.deviceData.whenOpen();
  }

  async whenCopied(signal?: AbortSignal): Promise<DeviceStores> {
    await this.whenSaved();
    const stores = await this.deviceData.whenOpen();

    if (!stores.store.hasLoaded() || !stores.store.hasTasks()) {
      return this.whenLoaded(signal);
    }

    void this.startRefresh(stores).catch(() => undefined);
    return stores;
  }

  async whenLoaded(signal = new AbortController().signal): Promise<DeviceStores> {
    const stores = await this.deviceData.whenOpen();

    try {
      await Promise.race([this.startRefresh(stores), whenAborted(signal)]);
    } catch (error) {
      this.keepLastLoad(stores, error);
    }

    return stores;
  }

  refreshRuns(signal: AbortSignal): Promise<DeviceRuns> {
    return this.syncServer.refreshRuns(signal);
  }

  queueChange(changedTaskId?: string): void {
    this.deviceData.notify('changeQueued', changedTaskId);
  }

  queueRuns(): void {
    this.deviceData.notify('runsQueued');
  }

  noticeTakenRuns(): void {
    this.deviceData.notify('runsChanged');
  }

  private startRefresh(stores: DeviceStores): Promise<CopyReplacement> {
    if (this.sessionRefresh?.stores !== stores) {
      const done = this.syncServer.refresh(new AbortController().signal);
      this.sessionRefresh = { stores, done };
    }

    return this.sessionRefresh.done;
  }

  private keepLastLoad({ store }: DeviceStores, error: unknown): void {
    if (!store.hasLoaded()) {
      this.sessionRefresh = null;
      throw error;
    }
  }
}
