import type { DeviceCopy } from '@run-my-day/core/contract';

import type {
  DeviceCopyApiInterface,
  DeviceServerApis,
} from '../../../src/device-data/device-data.domain';

type ListApis = Omit<DeviceServerApis, 'deviceCopyApi' | 'runLogApi'>;

export class DeviceCopyApiFake implements DeviceCopyApiInterface {
  private readonly listApis: ListApis;

  constructor(listApis: ListApis) {
    this.listApis = listApis;
  }

  async readCopy(signal: AbortSignal): Promise<DeviceCopy> {
    const { taskApi, routineApi, taskViewApi, playlistApi, dayAndTimeApi } = this.listApis;
    const [tasks, routines, taskViews, playlists, history] = await Promise.all([
      taskApi.listTasks(signal),
      routineApi.listRoutines(signal),
      taskViewApi.listTaskViews(signal),
      playlistApi.listPlaylists(signal),
      dayAndTimeApi.listDayAndTimeHistory(signal),
    ]);
    return { tasks, routines, taskViews, playlists, history };
  }
}
