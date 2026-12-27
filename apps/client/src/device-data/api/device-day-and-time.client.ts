import type { DayAndTimeVersion, SaveDayAndTimeRequest } from '@run-my-day/core/day-and-time';
import type {
  DayAndTimeApiInterface,
  SaveDayAndTimeResult,
} from '@run-my-day/core/day-and-time-screen';

import type {
  DeviceDataInterface,
  DeviceDayAndTimeClientInput,
  DeviceLoaderInterface,
} from '../device-data.domain';

export class DeviceDayAndTimeClient implements DayAndTimeApiInterface {
  private readonly deviceData: DeviceDataInterface;
  private readonly deviceLoader: DeviceLoaderInterface;
  private readonly serverApi: DayAndTimeApiInterface;

  constructor({ deviceData, deviceLoader, serverApi }: DeviceDayAndTimeClientInput) {
    this.deviceData = deviceData;
    this.deviceLoader = deviceLoader;
    this.serverApi = serverApi;
  }

  async listDayAndTimeHistory(signal: AbortSignal): Promise<DayAndTimeVersion[]> {
    const { store } = await this.deviceLoader.whenLoaded(signal);
    return store.readHistory();
  }

  async saveDayAndTime(request: SaveDayAndTimeRequest): Promise<SaveDayAndTimeResult> {
    const { store } = await this.deviceLoader.whenOpen();
    const result = await this.serverApi.saveDayAndTime(request, new AbortController().signal);

    if (result.type === 'saved') {
      store.saveHistory([...store.readHistory(), result.version]);
      this.deviceData.notify('copyReplaced');
    }

    return result;
  }
}
