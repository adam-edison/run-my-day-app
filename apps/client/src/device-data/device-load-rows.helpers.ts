import type { DeviceDatabase, DeviceTransaction } from './device-data.domain';
import { deviceLoad } from './device-data.schema';

export function readLoads(database: DeviceDatabase | DeviceTransaction) {
  return database.select().from(deviceLoad).all();
}

export function writeLoad(transaction: DeviceTransaction, loadedAt: string): void {
  const loaded = { hasTaskViews: true, hasPlaylists: true, hasBlocks: true, hasLabels: true };
  transaction.delete(deviceLoad).run();
  transaction
    .insert(deviceLoad)
    .values({ id: 1, loadedAt, ...loaded })
    .run();
}
