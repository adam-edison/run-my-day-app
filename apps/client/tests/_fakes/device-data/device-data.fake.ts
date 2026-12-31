import type {
  DeviceDataInterface,
  DeviceStores,
} from '../../../src/device-data/device-data.domain';
import type {
  DeviceDataEvent,
  DeviceDataListener,
} from '../../../src/device-data/device-data-event.domain';
import { createUnendingPromise } from '../unending-promise.fake';

export class DeviceDataFake implements DeviceDataInterface {
  private readonly listeners = new Set<DeviceDataListener>();

  readRememberedUser(): string | null {
    return 'device-user';
  }

  whenOpen(): Promise<DeviceStores> {
    return createUnendingPromise();
  }

  openFor(_userId: string): Promise<DeviceStores> {
    return createUnendingPromise();
  }

  subscribe(listener: DeviceDataListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notify(event: DeviceDataEvent, changedTaskId?: string): void {
    this.listeners.forEach(listener => listener(event, changedTaskId));
  }
}
