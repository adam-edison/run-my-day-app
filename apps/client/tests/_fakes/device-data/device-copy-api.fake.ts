import type { DeviceCopy } from '@run-my-day/core/contract';
import type { LabelApiInterface } from '@run-my-day/core/label';
import type { PlaylistApiInterface } from '@run-my-day/core/playlist';

import type {
  DeviceCopyApiInterface,
  DeviceServerApis,
} from '../../../src/device-data/device-data.domain';

interface ListApis extends Omit<
  DeviceServerApis,
  'deviceCopyApi' | 'runLogApi' | 'runningDeviceApi'
> {
  playlistApi: PlaylistApiInterface;
  labelApi: DeviceServerApis['labelApi'] & Pick<LabelApiInterface, 'listLabels'>;
}

export class DeviceCopyApiFake implements DeviceCopyApiInterface {
  private readonly listApis: ListApis;

  constructor(listApis: ListApis) {
    this.listApis = listApis;
  }

  async readCopy(signal: AbortSignal): Promise<DeviceCopy> {
    const { taskApi, routineApi, taskViewApi, playlistApi, labelApi, dayAndTimeApi } =
      this.listApis;
    const [tasks, routines, taskViews, playlists, labels, history] = await Promise.all([
      taskApi.listTasks(signal),
      routineApi.listRoutines(signal),
      taskViewApi.listTaskViews(signal),
      playlistApi.listPlaylists(signal),
      labelApi.listLabels(signal),
      dayAndTimeApi.listDayAndTimeHistory(signal),
    ]);
    return { tasks, routines, taskViews, playlists, labels, history };
  }
}
