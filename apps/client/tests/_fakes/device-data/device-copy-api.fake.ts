import type { AnnouncementSettings, DefaultSoundSettings } from '@run-my-day/core/announcement';
import type { BlockApiInterface } from '@run-my-day/core/block';
import type { DeviceCopy } from '@run-my-day/core/contract';
import type { LabelApiInterface } from '@run-my-day/core/label';
import type { OwnSound } from '@run-my-day/core/own-sound';
import type { PlaylistApiInterface } from '@run-my-day/core/playlist';
import { listRecordPlays, toLastTaskRuns } from '@run-my-day/core/skipped-task';
import type { PlayedTrack } from '@run-my-day/core/track-play';

import type {
  DeviceCopyApiInterface,
  DeviceServerApis,
} from '../../../src/device-data/device-server.domain';
import type { RunLogServerFake } from '../routine-run/run-log-server.fake';
import type { RunningDeviceServerFake } from '../routine-run/running-device-server.fake';

interface ListApis extends Omit<
  DeviceServerApis,
  'deviceCopyApi' | 'runLogApi' | 'runningDeviceApi'
> {
  playlistApi: PlaylistApiInterface;
  blockApi: BlockApiInterface;
  trackPlayApi: DeviceServerApis['trackPlayApi'] & { listPlayedTracks(): Promise<PlayedTrack[]> };
  announcementSettingsApi: DeviceServerApis['announcementSettingsApi'] & {
    readAnnouncementSettings(): Promise<AnnouncementSettings>;
  };
  defaultSoundApi: DeviceServerApis['defaultSoundApi'] & {
    readDefaultSound(): Promise<DefaultSoundSettings>;
  };
  ownSoundApi: DeviceServerApis['ownSoundApi'] & { listOwnSounds(): Promise<OwnSound[]> };
  labelApi: DeviceServerApis['labelApi'] & Pick<LabelApiInterface, 'listLabels'>;
}

export class DeviceCopyApiFake implements DeviceCopyApiInterface {
  private readonly listApis: ListApis;
  private readonly runningDeviceApi: Pick<RunningDeviceServerFake, 'stored'>;
  private readonly runLogApi: Pick<RunLogServerFake, 'ends'>;

  constructor(
    listApis: ListApis,
    runningDeviceApi: Pick<RunningDeviceServerFake, 'stored'>,
    runLogApi: Pick<RunLogServerFake, 'ends'>
  ) {
    this.listApis = listApis;
    this.runningDeviceApi = runningDeviceApi;
    this.runLogApi = runLogApi;
  }

  async readCopy(signal: AbortSignal): Promise<DeviceCopy> {
    const { taskApi, routineApi, taskViewApi, playlistApi } = this.listApis;
    const { trackPlayApi, blockApi, labelApi, dayAndTimeApi, defaultSoundApi } = this.listApis;
    const [
      tasks,
      routines,
      taskViews,
      playlists,
      playedTracks,
      blocks,
      labels,
      history,
      sound,
      ownSounds,
    ] = await Promise.all([
      taskApi.listTasks(signal),
      routineApi.listRoutines(signal),
      taskViewApi.listTaskViews(signal),
      playlistApi.listPlaylists(signal),
      trackPlayApi.listPlayedTracks(),
      blockApi.listBlocks(signal),
      labelApi.listLabels(signal),
      dayAndTimeApi.listDayAndTimeHistory(signal),
      defaultSoundApi.readDefaultSound(),
      this.listApis.ownSoundApi.listOwnSounds(),
    ]);
    const lists = { tasks, routines, taskViews, playlists, playedTracks, blocks, labels, history };
    const { announcementSettingsApi } = this.listApis;
    const announcementSettings = await announcementSettingsApi.readAnnouncementSettings();
    const { stored: runningDevice } = this.runningDeviceApi;
    const settings = { announcementSettings, defaultSound: sound };
    const plays = this.runLogApi.ends.flatMap(({ runId, stepRuns }) =>
      listRecordPlays(runId, stepRuns)
    );
    const lastTaskRuns = toLastTaskRuns(plays);
    return { ...lists, ...settings, ownSounds, lastTaskRuns, runningDevice };
  }
}
