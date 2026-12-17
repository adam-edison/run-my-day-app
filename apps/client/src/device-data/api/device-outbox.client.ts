import type { OutboxChange, OutboxEntry } from '@run-my-day/core/sync';
import { asc, eq } from 'drizzle-orm';

import type { DeviceDatabase, DeviceOutboxInterface } from '../device-data.domain';
import { outboxEntry, refusedChange } from '../device-data.schema';

export class DeviceOutboxClient implements DeviceOutboxInterface {
  private readonly database: DeviceDatabase;

  constructor(database: DeviceDatabase) {
    this.database = database;
  }

  readQueuedEntries(): OutboxEntry[] {
    const bySequence = asc(outboxEntry.sequence);
    const rows = this.database.select().from(outboxEntry).orderBy(bySequence).all();
    return rows.map(({ id, change }) => ({ id, change }));
  }

  removeEntry(id: string): void {
    const matchesEntry = eq(outboxEntry.id, id);
    this.database.delete(outboxEntry).where(matchesEntry).run();
  }

  refuseEntry(entry: OutboxEntry, rejection: string): void {
    const itemId = toItemId(entry);
    const update = { set: { rejection }, target: refusedChange.itemId };
    const matchesEntry = eq(outboxEntry.id, entry.id);
    this.database.transaction(transaction => {
      transaction.delete(outboxEntry).where(matchesEntry).run();
      transaction
        .insert(refusedChange)
        .values({ itemId, rejection })
        .onConflictDoUpdate(update)
        .run();
    });
  }

  readRefusal(itemId: string): string | null {
    const matchesItem = eq(refusedChange.itemId, itemId);
    const row = this.database.select().from(refusedChange).where(matchesItem).get();
    return row?.rejection ?? null;
  }

  clearRefusal(itemId: string): void {
    const matchesItem = eq(refusedChange.itemId, itemId);
    this.database.delete(refusedChange).where(matchesItem).run();
  }
}

function toItemId({ id, change }: OutboxEntry): string {
  return isCreation(change) ? id : change.request.id;
}

function isCreation(
  change: OutboxChange
): change is Extract<OutboxChange, { type: 'createTask' | 'createRoutine' }> {
  return change.type === 'createTask' || change.type === 'createRoutine';
}
