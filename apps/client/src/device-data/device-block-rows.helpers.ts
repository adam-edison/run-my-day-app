import { type Block, withoutTaskView } from '@run-my-day/core/block';
import { asc } from 'drizzle-orm';

import type { DeviceDatabase, DeviceTransaction } from './device-data.domain';
import { deviceBlock } from './device-data.schema';

export function readBlockRows(database: DeviceDatabase | DeviceTransaction) {
  const byPosition = asc(deviceBlock.position);
  return database.select().from(deviceBlock).orderBy(byPosition).all();
}

export function writeBlocks(transaction: DeviceTransaction, blocks: Block[]): void {
  transaction.delete(deviceBlock).run();
  blocks.forEach((block, position) =>
    transaction.insert(deviceBlock).values({ id: block.id, position, block }).run()
  );
}

export function takeViewFromBlocks(transaction: DeviceTransaction, taskViewId: string): void {
  const rows = readBlockRows(transaction);
  const blocks = rows.map(row => withoutTaskView(row.block, taskViewId));
  writeBlocks(transaction, blocks);
}
