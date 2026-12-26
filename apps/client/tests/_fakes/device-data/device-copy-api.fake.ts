import type { DeviceCopy } from '@run-my-day/core/contract';
import type { MediaButtonsApiInterface } from '@run-my-day/core/media-buttons-screen';

import type {
  DeviceCopyApiInterface,
  DeviceServerApis,
} from '../../../src/device-data/device-data.domain';

interface ListApis extends Omit<DeviceServerApis, 'deviceCopyApi' | 'runLogApi'> {
  mediaButtonsApi: MediaButtonsApiInterface;
}

export class DeviceCopyApiFake implements DeviceCopyApiInterface {
  private readonly listApis: ListApis;

  constructor(listApis: ListApis) {
    this.listApis = listApis;
  }

  async readCopy(signal: AbortSignal): Promise<DeviceCopy> {
    const { taskApi, routineApi, taskViewApi, dayAndTimeApi, mediaButtonsApi } = this.listApis;
    const [tasks, routines, taskViews, history, mediaButtons] = await Promise.all([
      taskApi.listTasks(signal),
      routineApi.listRoutines(signal),
      taskViewApi.listTaskViews(signal),
      dayAndTimeApi.listDayAndTimeHistory(signal),
      mediaButtonsApi.readMediaButtons(signal),
    ]);
    return { tasks, routines, taskViews, history, mediaButtons };
  }
}
