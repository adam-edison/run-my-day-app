import type { AppClients } from '../../../src/app.domain';
import { DeviceAnnouncementVolumeClient } from '../../../src/device-data/api/device-announcement-volume.client';
import { DeviceBlockClient } from '../../../src/device-data/api/device-block.client';
import { DeviceDayAndTimeClient } from '../../../src/device-data/api/device-day-and-time.client';
import { DeviceAnnouncementSettingsClient } from '../../../src/device-data/api/device-announcement-settings.client';
import { DeviceDefaultSoundClient } from '../../../src/device-data/api/device-default-sound.client';
import { DeviceLabelClient } from '../../../src/device-data/api/device-label.client';
import { DeviceLoaderClient } from '../../../src/device-data/api/device-loader.client';
import { DeviceOwnSoundClient } from '../../../src/device-data/api/device-own-sound.client';
import { DevicePlaylistClient } from '../../../src/device-data/api/device-playlist.client';
import { DeviceRoutineClient } from '../../../src/device-data/api/device-routine.client';
import { DeviceRunClient } from '../../../src/device-data/api/device-run.client';
import { ScreenPaintClient } from '../../../src/device-data/api/screen-paint.client';
import { DeviceSpeechTextClient } from '../../../src/device-data/api/device-speech-text.client';
import { DeviceTaskClient } from '../../../src/device-data/api/device-task.client';
import { DeviceTaskListClient } from '../../../src/device-data/api/device-task-list.client';
import { DeviceTaskViewClient } from '../../../src/device-data/api/device-task-view.client';
import { SyncOutboxClient } from '../../../src/device-data/api/sync-outbox.client';
import { SyncServerClient } from '../../../src/device-data/api/sync-server.client';
import type { ClockClientInterface } from '../../../src/clock/clock.domain';
import type { DeviceDatabase } from '../../../src/device-data/device-data.domain';
import type { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { createAppClientsFake } from '../app-clients.fake';
import { createOpenDeviceData } from './open-device-data';

export function createDeviceAppClients(
  database: DeviceDatabase,
  { apis, ids, session, connectionEvents, changeStream }: DeviceServerFake,
  deviceClock?: ClockClientInterface
): AppClients {
  const fakes = { ids, session, connectionEvents, changeStream, clock: deviceClock };
  const clients = createAppClientsFake(fakes);
  const { clock, deviceTimeZone } = clients;
  const deviceData = createOpenDeviceData(database, { clock, deviceTimeZone });
  const syncServer = new SyncServerClient({ deviceData, serverApis: apis, clock });
  const deviceLoader = new DeviceLoaderClient(deviceData, syncServer, new ScreenPaintClient());
  const changeInput = { deviceLoader, ids, clock };
  const deviceRun = new DeviceRunClient(changeInput);
  return {
    ...clients,
    deviceData,
    blockApi: new DeviceBlockClient({ deviceLoader, ids, clock }),
    syncApis: { outbox: new SyncOutboxClient(deviceData), syncServer },
    taskApi: new DeviceTaskClient(changeInput),
    taskListApi: new DeviceTaskListClient({ deviceLoader, clock, deviceTimeZone }),
    speechTextApi: new DeviceSpeechTextClient({ deviceLoader, clock, deviceTimeZone }),
    taskViewApi: new DeviceTaskViewClient(changeInput),
    routineApi: new DeviceRoutineClient(changeInput),
    labelApi: new DeviceLabelClient(changeInput),
    playlistApi: new DevicePlaylistClient(changeInput),
    announcementSettingsApi: new DeviceAnnouncementSettingsClient({ deviceLoader, ids }),
    defaultSoundApi: new DeviceDefaultSoundClient({ deviceData, deviceLoader, ids }),
    announcementVolumeApi: new DeviceAnnouncementVolumeClient({ deviceData, deviceLoader }),
    ownSoundApi: new DeviceOwnSoundClient({ deviceData, ...changeInput }),
    runLogApi: deviceRun,
    runStore: deviceRun,
    dayAndTimeApi: new DeviceDayAndTimeClient({
      deviceData,
      deviceLoader,
      serverApi: apis.dayAndTimeApi,
    }),
  };
}
