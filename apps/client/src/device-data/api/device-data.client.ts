import { drizzle } from 'drizzle-orm/expo-sqlite';
import { openDatabaseAsync } from 'expo-sqlite';

import deviceMigrations from '../../../drizzle/migrations';
import type {
  DeviceDataInterface,
  DeviceMomentSource,
  DeviceStores,
  DeviceUserInterface,
} from '../device-data.domain';
import type { DeviceDataEvent, DeviceDataListener } from '../device-data-event.domain';
import { updateDeviceDatabase } from '../device-database.helpers';
import { DeviceOutboxClient } from './device-outbox.client';
import { DeviceRunStoreClient } from './device-run-store.client';
import { DeviceStoreClient } from './device-store.client';

const KEEP_LONG_RUN_IN_MEMORY = 'PRAGMA cache_size = -32000';

export class DeviceDataClient implements DeviceDataInterface {
  private readonly deviceUser: DeviceUserInterface;
  private readonly appVersion: string;
  private readonly momentSource: DeviceMomentSource;
  private readonly waiters = new Set<(stores: Promise<DeviceStores>) => void>();
  private readonly listeners = new Set<DeviceDataListener>();
  private opened: { userId: string; stores: Promise<DeviceStores> } | null = null;

  constructor(
    deviceUser: DeviceUserInterface,
    appVersion: string,
    momentSource: DeviceMomentSource
  ) {
    this.deviceUser = deviceUser;
    this.appVersion = appVersion;
    this.momentSource = momentSource;
  }

  readRememberedUser(): string | null {
    return this.deviceUser.read();
  }

  whenOpen(): Promise<DeviceStores> {
    if (this.opened !== null) {
      return this.opened.stores;
    }

    return new Promise((resolve, reject) => {
      this.waiters.add(stores => stores.then(resolve, reject));
    });
  }

  openFor(userId: string): Promise<DeviceStores> {
    if (this.opened?.userId === userId) {
      return this.opened.stores;
    }

    const stores = openDeviceStores(userId, this.appVersion, this.momentSource);
    this.opened = { userId, stores };
    this.deviceUser.remember(userId);
    this.waiters.forEach(resolve => resolve(stores));
    this.waiters.clear();
    return stores;
  }

  subscribe(listener: DeviceDataListener): () => void {
    this.listeners.add(listener);

    return () => {
      this.listeners.delete(listener);
    };
  }

  notify(event: DeviceDataEvent, changedTaskId?: string): void {
    this.listeners.forEach(listener => listener(event, changedTaskId));
  }
}

async function openDeviceStores(
  userId: string,
  appVersion: string,
  momentSource: DeviceMomentSource
): Promise<DeviceStores> {
  const sqlite = await openDatabaseAsync(`run-my-day-${userId}.db`);
  await sqlite.execAsync(KEEP_LONG_RUN_IN_MEMORY);
  const database = drizzle(sqlite);
  await updateDeviceDatabase(database, deviceMigrations);
  const outbox = new DeviceOutboxClient(database);
  outbox.startVersion(appVersion);
  const store = new DeviceStoreClient(database, momentSource);
  return { database, store, outbox, runs: new DeviceRunStoreClient(database) };
}
