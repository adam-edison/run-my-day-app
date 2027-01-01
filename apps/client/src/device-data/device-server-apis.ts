import { AnnouncementSettingsApiClient } from '../announcement/api/announcement-settings-api.client';
import { DefaultSoundApiClient } from '../announcement/api/default-sound-api.client';
import { BlockApiClient } from '../block/api/block-api.client';
import { DayAndTimeApiClient } from '../day-and-time/api/day-and-time-api.client';
import { LabelApiClient } from '../label/api/label-api.client';
import { TrackPlayApiClient } from '../music-library/api/track-play-api.client';
import { OwnSoundApiClient } from '../own-sound/api/own-sound-api.client';
import { PlaylistApiClient } from '../playlist/api/playlist-api.client';
import { RoutineApiClient } from '../routine/api/routine-api.client';
import { RunLogApiClient } from '../routine-run/api/run-log-api.client';
import { RunningDeviceApiClient } from '../routine-run/api/running-device-api.client';
import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';
import { TaskApiClient } from '../task/api/task-api.client';
import { TaskViewApiClient } from '../task-view/api/task-view-api.client';
import { DeviceCopyApiClient } from './api/device-copy-api.client';
import type { DeviceServerApis } from './device-server.domain';

export function createDeviceServerApis(
  serverConnection: ServerConnectionInterface
): DeviceServerApis {
  return {
    deviceCopyApi: new DeviceCopyApiClient({ serverConnection }),
    taskApi: new TaskApiClient({ serverConnection }),
    routineApi: new RoutineApiClient({ serverConnection }),
    taskViewApi: new TaskViewApiClient({ serverConnection }),
    labelApi: new LabelApiClient({ serverConnection }),
    playlistApi: new PlaylistApiClient({ serverConnection }),
    blockApi: new BlockApiClient({ serverConnection }),
    trackPlayApi: new TrackPlayApiClient({ serverConnection }),
    dayAndTimeApi: new DayAndTimeApiClient({ serverConnection }),
    announcementSettingsApi: new AnnouncementSettingsApiClient({ serverConnection }),
    defaultSoundApi: new DefaultSoundApiClient({ serverConnection }),
    ownSoundApi: new OwnSoundApiClient({ serverConnection }),
    runLogApi: new RunLogApiClient({ serverConnection }),
    runningDeviceApi: new RunningDeviceApiClient({ serverConnection }),
  };
}
