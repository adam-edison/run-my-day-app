import type { DeviceCopy } from '@run-my-day/core/contract';
import type { Task } from '@run-my-day/core/task';

import { startSync } from '../../../../../packages/core/tests/_fixtures/sync/sync-fakes';
import { DeviceLoaderClient } from '../../../src/device-data/api/device-loader.client';
import { ScreenPaintClient } from '../../../src/device-data/api/screen-paint.client';
import { DeviceOutboxClient } from '../../../src/device-data/api/device-outbox.client';
import { DeviceRunStoreClient } from '../../../src/device-data/api/device-run-store.client';
import { DeviceStoreClient } from '../../../src/device-data/api/device-store.client';
import { SyncOutboxClient } from '../../../src/device-data/api/sync-outbox.client';
import { SyncServerClient } from '../../../src/device-data/api/sync-server.client';
import type { DeviceStores } from '../../../src/device-data/device-data.domain';
import { DeviceDataFake } from '../../_fakes/device-data/device-data.fake';
import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { openDeviceDatabase } from './device-database';
import { deviceMomentSource } from './open-device-data';

const emptyCopy: DeviceCopy = {
  tasks: [],
  routines: [],
  taskViews: [],
  playlists: [],
  blocks: [],
  playedTracks: [],
  labels: [],
  history: [],
  runningDevice: null,
};

export async function openHeldCopies(onDevice: Task[] | null) {
  const stores = await openAccount();

  if (onDevice !== null) {
    const loadedAt = '2026-12-17T08:00:00.000Z';
    stores.store.replaceWithServerCopy({ ...emptyCopy, tasks: onDevice, loadedAt });
  }

  const deviceData = new AccountDeviceDataFake(stores);
  const reads: PromiseWithResolvers<DeviceCopy>[] = [];
  const deviceCopyApi = {
    readCopy(): Promise<DeviceCopy> {
      const read = Promise.withResolvers<DeviceCopy>();
      reads.push(read);
      return read.promise;
    },
  };
  const server = new DeviceServerFake({ tasks: onDevice ?? [] });
  const serverApis = { ...server.apis, deviceCopyApi };
  const { clock } = deviceMomentSource;
  const syncServer = new SyncServerClient({ deviceData, serverApis, clock });
  const loader = new DeviceLoaderClient(deviceData, syncServer, new ScreenPaintClient());
  const events: string[] = [];
  deviceData.subscribe(event => events.push(event));

  return {
    ...stores,
    deviceData,
    server,
    syncServer,
    loader,
    reads,
    startSync: () => startSync(new SyncOutboxClient(deviceData), syncServer),
    countSavedCopies: () => events.filter(event => event === 'copyReplaced').length,
    readTitles: () => stores.store.readTasks().map(task => task.title),
  };
}

export async function openAccount(): Promise<DeviceStores> {
  const database = await openDeviceDatabase();
  const store = new DeviceStoreClient(database, deviceMomentSource);
  const outbox = new DeviceOutboxClient(database);
  return { database, store, outbox, runs: new DeviceRunStoreClient(database) };
}

export function toCopy(tasks: Task[]): DeviceCopy {
  return { ...emptyCopy, tasks };
}

export async function letRequestsStart(): Promise<void> {
  await new Promise(resolve => setTimeout(resolve, 10));
}

class AccountDeviceDataFake extends DeviceDataFake {
  private stores: DeviceStores;

  constructor(stores: DeviceStores) {
    super();
    this.stores = stores;
  }

  signInWith(stores: DeviceStores): void {
    this.stores = stores;
  }

  override async whenOpen(): Promise<DeviceStores> {
    return this.stores;
  }
}
