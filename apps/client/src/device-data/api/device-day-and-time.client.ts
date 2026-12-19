import type { DayAndTimeVersion, SaveDayAndTimeRequest } from '@run-my-day/core/day-and-time';
import type {
  DayAndTimeApiInterface,
  SaveDayAndTimeResult,
} from '@run-my-day/core/day-and-time-screen';

import type { DeviceLoaderInterface } from '../device-data.domain';

export class DeviceDayAndTimeClient implements DayAndTimeApiInterface {
  private readonly deviceLoader: DeviceLoaderInterface;
  private readonly serverApi: DayAndTimeApiInterface;

  constructor(deviceLoader: DeviceLoaderInterface, serverApi: DayAndTimeApiInterface) {
    this.deviceLoader = deviceLoader;
    this.serverApi = serverApi;
  }

  async listDayAndTimeHistory(signal: AbortSignal): Promise<DayAndTimeVersion[]> {
    const { store } = await this.deviceLoader.whenLoaded(signal);
    return store.readHistory();
  }

  async saveDayAndTime(
    request: SaveDayAndTimeRequest,
    signal: AbortSignal
  ): Promise<SaveDayAndTimeResult> {
    const result = await this.serverApi.saveDayAndTime(request, signal);

    if (result.type === 'saved') {
      const { store } = await this.deviceLoader.whenOpen();
      store.saveHistory([...store.readHistory(), result.version]);
    }

    return result;
  }
}
