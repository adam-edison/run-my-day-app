import {
  findAllRefusedEntryIds,
  findDroppedUndoIds,
  findItemRefusals,
  findRefusedEntryIds,
  findUndoneRefusalIds,
  type OutboxEntry,
  type StoredOutboxEntry,
  toAcceptance,
  toItemId,
  toSendableEntries,
} from '@run-my-day/core/sync';
import { asc, eq, inArray } from 'drizzle-orm';

import type {
  DeviceChange,
  DeviceDatabase,
  DeviceOutboxInterface,
  DeviceTransaction,
} from '../device-data.domain';
import { deviceAppVersion, outboxEntry } from '../device-data.schema';

export class DeviceOutboxClient implements DeviceOutboxInterface {
  private readonly database: DeviceDatabase;

  constructor(database: DeviceDatabase) {
    this.database = database;
  }

  readQueuedEntries(): OutboxEntry[] {
    const entries = readStoredEntries(this.database);
    return toSendableEntries(entries);
  }

  removeEntry(entry: OutboxEntry): void {
    this.database.transaction(transaction => {
      const entries = readStoredEntries(transaction);
      const { removedIds, shortened, requeuedIds } = toAcceptance(entries, entry);
      const isRemoved = inArray(outboxEntry.id, removedIds);
      transaction.delete(outboxEntry).where(isRemoved).run();

      for (const { id, change } of shortened) {
        const matchesEntry = eq(outboxEntry.id, id);
        transaction.update(outboxEntry).set({ change }).where(matchesEntry).run();
      }

      const isRequeued = inArray(outboxEntry.id, requeuedIds);
      transaction.update(outboxEntry).set({ refusal: null }).where(isRequeued).run();
    });
  }

  refuseEntry(entry: OutboxEntry, rejection: string): void {
    this.database.transaction(transaction => {
      const entries = readStoredEntries(transaction);
      const matchesEntry = eq(outboxEntry.id, entry.id);
      transaction.update(outboxEntry).set({ refusal: rejection }).where(matchesEntry).run();
      const undoneIds = findUndoneRefusalIds(entries, entry);
      const isUndone = inArray(outboxEntry.id, undoneIds);
      transaction.delete(outboxEntry).where(isUndone).run();
    });
  }

  readRefusals(itemId: string): string[] {
    const entries = readStoredEntries(this.database);
    return findItemRefusals(entries, itemId);
  }

  readRefusedEntries(): StoredOutboxEntry[] {
    const entries = readStoredEntries(this.database);
    return entries.filter(entry => entry.refusal !== null);
  }

  forgetDroppedUndos(itemId: string): void {
    const entries = readStoredEntries(this.database);
    const droppedIds = findDroppedUndoIds(entries, itemId);
    const isDropped = inArray(outboxEntry.id, droppedIds);
    this.database.delete(outboxEntry).where(isDropped).run();
  }

  startVersion(version: string): void {
    this.database.transaction(transaction => {
      const stored = transaction.select().from(deviceAppVersion).get();

      if (stored?.version === version) {
        return;
      }

      const entries = readStoredEntries(transaction);
      const requeued = findAllRefusedEntryIds(entries);
      const isRequeued = inArray(outboxEntry.id, requeued);
      transaction.update(outboxEntry).set({ refusal: null }).where(isRequeued).run();
      const update = { set: { version }, target: deviceAppVersion.id };
      transaction
        .insert(deviceAppVersion)
        .values({ id: 1, version })
        .onConflictDoUpdate(update)
        .run();
    });
  }
}

export function readStoredEntries(
  database: DeviceDatabase | DeviceTransaction
): StoredOutboxEntry[] {
  const bySequence = asc(outboxEntry.sequence);
  const rows = database.select().from(outboxEntry).orderBy(bySequence).all();
  return rows.map(({ id, change, refusal }) => ({ id, change, refusal }));
}

export function queueChange(transaction: DeviceTransaction, { entry, itemId }: DeviceChange): void {
  const entries = readStoredEntries(transaction);
  const requeued = findRefusedEntryIds(entries, itemId);
  const isRequeued = inArray(outboxEntry.id, requeued);
  transaction.update(outboxEntry).set({ refusal: null }).where(isRequeued).run();
  transaction.insert(outboxEntry).values(entry).run();
}

export function isChangedAgain(
  entries: StoredOutboxEntry[],
  { sentEntryId, itemId }: { sentEntryId: string; itemId: string }
): boolean {
  const others = entries.filter(entry => entry.id !== sentEntryId);
  return others.some(entry => toItemId(entry) === itemId);
}

export function hasChanges(entries: StoredOutboxEntry[]): boolean {
  const sendable = toSendableEntries(entries);
  return sendable.some(({ change }) => change.type !== 'saveRunningDevice');
}
