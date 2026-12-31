import { vi } from 'vitest';

import { DeviceSpeechTextClient } from '../../../src/device-data/api/device-speech-text.client';
import { DeviceTaskClient } from '../../../src/device-data/api/device-task.client';
import { SyncOutboxClient } from '../../../src/device-data/api/sync-outbox.client';
import { SyncServerClient } from '../../../src/device-data/api/sync-server.client';
import type { DeviceDataEvent } from '../../../src/device-data/device-data-event.domain';
import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { IdClientFake } from '../../_fakes/id/id-client.fake';
import { openDeviceDatabase } from './device-database';
import { toCopy } from './held-copies';
import { toNumberedTasks } from './numbered-tasks';
import {
  createOpenDeviceData,
  createOpenDeviceLoader,
  deviceMomentSource,
} from './open-device-data';

const loadedAt = '2026-12-17T08:00:00.000Z';

export async function openCountedDevice(taskCount: number) {
  const reads: { sql: string; rowCount: number }[] = [];
  const database = await openDeviceDatabase((sql, rowCount) => reads.push({ sql, rowCount }));
  const tasks = toNumberedTasks(taskCount);
  const clock = {
    moment: loadedAt,
    now(): Date {
      return new Date(this.moment);
    },
  };
  const momentSource = { ...deviceMomentSource, clock };
  const deviceData = createOpenDeviceData(database, momentSource);
  const { store } = await deviceData.whenOpen();
  const copy = toCopy(tasks);
  store.replaceWithServerCopy({ ...copy, loadedAt });
  const events: [DeviceDataEvent, string | undefined][] = [];
  deviceData.subscribe((event, changedTaskId) => events.push([event, changedTaskId]));
  const queueChange = vi.fn();
  const deviceLoader = createOpenDeviceLoader(deviceData, queueChange);
  const server = new DeviceServerFake({ tasks });
  return {
    clock,
    reads,
    events,
    store,
    server,
    queueChange,
    outbox: new SyncOutboxClient(deviceData),
    syncServer: new SyncServerClient({ deviceData, serverApis: server.apis, clock }),
    taskApi: new DeviceTaskClient({ deviceLoader, ids: new IdClientFake(), clock }),
    speechTextApi: new DeviceSpeechTextClient({ deviceLoader, ...momentSource }),
  };
}
