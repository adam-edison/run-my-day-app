import type { DeviceStores } from '../../../src/device-data/device-data.domain';
import { DeviceDataFake } from './device-data.fake';

export class PersonalDeviceDataFake extends DeviceDataFake {
  private readonly dataByUser: Record<string, DeviceDataFake>;
  private readonly firstOpening = Promise.withResolvers<DeviceStores>();
  private opened: DeviceDataFake | undefined;

  constructor(dataByUser: Record<string, DeviceDataFake>) {
    super();
    this.dataByUser = dataByUser;
  }

  override openFor(userId: string): Promise<DeviceStores> {
    this.opened = this.dataByUser[userId];
    const stores = this.whenOpen();
    this.firstOpening.resolve(stores);
    return stores;
  }

  override whenOpen(): Promise<DeviceStores> {
    return this.opened?.whenOpen() ?? this.firstOpening.promise;
  }
}
