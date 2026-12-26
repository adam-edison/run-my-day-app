import type { AppClients } from '../../../src/app.domain';
import { DeviceDayAndTimeClient } from '../../../src/device-data/api/device-day-and-time.client';
import { DeviceLoaderClient } from '../../../src/device-data/api/device-loader.client';
import { DeviceRoutineClient } from '../../../src/device-data/api/device-routine.client';
import { DeviceTaskClient } from '../../../src/device-data/api/device-task.client';
import { DeviceTaskViewClient } from '../../../src/device-data/api/device-task-view.client';
import { SyncOutboxClient } from '../../../src/device-data/api/sync-outbox.client';
import { SyncServerClient } from '../../../src/device-data/api/sync-server.client';
import type { DeviceDatabase } from '../../../src/device-data/device-data.domain';
import type { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { createAppClientsFake } from '../app-clients.fake';
import { createOpenDeviceData } from './open-device-data';

export function createDeviceAppClients(
  database: DeviceDatabase,
  { apis, ids, session, connectionEvents }: DeviceServerFake
): AppClients {
  const clients = createAppClientsFake({ ids, session, connectionEvents });
  const { clock } = clients;
  const deviceData = createOpenDeviceData(database);
  const syncServer = new SyncServerClient({ deviceData, serverApis: apis, clock });
  const deviceLoader = new DeviceLoaderClient(deviceData, syncServer);
  return {
    ...clients,
    deviceData,
    syncApis: { outbox: new SyncOutboxClient(deviceData), syncServer },
    taskApi: new DeviceTaskClient({ deviceLoader, ids, clock }),
    taskViewApi: new DeviceTaskViewClient({ deviceLoader, ids, clock }),
    routineApi: new DeviceRoutineClient({ deviceLoader, ids, clock }),
    dayAndTimeApi: new DeviceDayAndTimeClient(deviceLoader, apis.dayAndTimeApi),
  };
}
