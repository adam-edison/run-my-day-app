import type {
  DeviceDataEvent,
  DeviceDataInterface,
  DeviceStores,
} from '../../../src/device-data/device-data.domain';
import { createUnendingPromise } from '../unending-promise.fake';

export class DeviceDataFake implements DeviceDataInterface {
  private readonly listeners = new Set<(event: DeviceDataEvent) => void>();

  readRememberedUser(): string | null {
    return 'device-user';
  }

  whenOpen(): Promise<DeviceStores> {
    return createUnendingPromise();
  }

  openFor(_userId: string): Promise<DeviceStores> {
    return createUnendingPromise();
  }

  subscribe(listener: (event: DeviceDataEvent) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notify(event: DeviceDataEvent): void {
    this.listeners.forEach(listener => listener(event));
  }
}
