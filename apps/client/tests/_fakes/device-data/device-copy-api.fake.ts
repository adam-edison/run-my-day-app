import type { DeviceCopy } from '@run-my-day/core/contract';
import type { LabelApiInterface } from '@run-my-day/core/label';
import type { PlaylistApiInterface } from '@run-my-day/core/playlist';

import type {
  DeviceCopyApiInterface,
  DeviceServerApis,
} from '../../../src/device-data/device-data.domain';
import type { RunningDeviceServerFake } from '../routine-run/running-device-server.fake';

interface ListApis extends Omit<
  DeviceServerApis,
  'deviceCopyApi' | 'runLogApi' | 'runningDeviceApi'
> {
  playlistApi: PlaylistApiInterface;
  labelApi: DeviceServerApis['labelApi'] & Pick<LabelApiInterface, 'listLabels'>;
}

export class DeviceCopyApiFake implements DeviceCopyApiInterface {
  private readonly listApis: ListApis;
  private readonly runningDeviceApi: Pick<RunningDeviceServerFake, 'stored'>;

  constructor(listApis: ListApis, runningDeviceApi: Pick<RunningDeviceServerFake, 'stored'>) {
    this.listApis = listApis;
    this.runningDeviceApi = runningDeviceApi;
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
    const { stored: runningDevice } = this.runningDeviceApi;
    return { tasks, routines, taskViews, playlists, labels, history, runningDevice };
  }
}
