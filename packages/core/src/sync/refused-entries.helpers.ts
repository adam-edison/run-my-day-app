import type { OutboxChange, OutboxEntry, StoredOutboxEntry } from './sync.domain';

const itemSaveTypes: OutboxChange['type'][] = ['updateTask', 'updateRoutine'];

export function toItemId({ id, change }: OutboxEntry): string {
  if (isCreation(change)) {
    return id;
  }

  return isRunRecord(change) ? change.request.runId : change.request.id;
}

export function isSentWithoutChangeId(change: OutboxChange): boolean {
  return isCreation(change) || isRunRecord(change);
}

export function toSendableEntries(entries: StoredOutboxEntry[]): OutboxEntry[] {
  const sendable = entries.filter(entry => entry.refusal === null);
  return sendable.map(({ id, change }) => ({ id, change }));
}

export function findRemovedOnAcceptance(
  entries: StoredOutboxEntry[],
  accepted: OutboxEntry
): string[] {
  const isItemSave = itemSaveTypes.includes(accepted.change.type);
  const itemId = toItemId(accepted);
  const replaced = isItemSave
    ? entries.filter(entry => isRefusedSaveOf(entry, itemId) && entry.id !== accepted.id)
    : [];
  return [accepted.id, ...replaced.map(entry => entry.id)];
}

export function findAllRefusedEntryIds(entries: StoredOutboxEntry[]): string[] {
  const refused = entries.filter(entry => entry.refusal !== null);
  return refused.map(entry => entry.id);
}

export function findRefusedEntryIds(entries: StoredOutboxEntry[], itemId: string): string[] {
  const refused = entries.filter(entry => entry.refusal !== null && toItemId(entry) === itemId);
  return refused.map(entry => entry.id);
}

export function findItemRefusals(entries: StoredOutboxEntry[], itemId: string): string[] {
  const itemEntries = entries.filter(entry => toItemId(entry) === itemId);
  const isWaiting = itemEntries.some(entry => entry.refusal === null);
  const refusals = itemEntries.flatMap(({ refusal }) => (refusal === null ? [] : [refusal]));
  return isWaiting ? [] : refusals;
}

export function findRefusedItemIds(entries: StoredOutboxEntry[]): string[] {
  const refused = entries.filter(entry => entry.refusal !== null);
  const itemIds = refused.map(toItemId);
  return [...new Set(itemIds)];
}

export function withRefusedItemsKept<Item extends { id: string }>(
  serverItems: Item[],
  deviceItems: Item[],
  refusedItemIds: string[]
): Item[] {
  const devicePairs = deviceItems.map(item => [item.id, item] as const);
  const serverIdList = serverItems.map(item => item.id);
  const deviceById = new Map(devicePairs);
  const serverIds = new Set(serverIdList);
  const kept = serverItems.flatMap(item => {
    const deviceItem = refusedItemIds.includes(item.id) ? deviceById.get(item.id) : item;
    return deviceItem === undefined ? [] : [deviceItem];
  });
  const addedOnDevice = deviceItems.filter(
    item => refusedItemIds.includes(item.id) && !serverIds.has(item.id)
  );
  return [...kept, ...addedOnDevice];
}

function isRefusedSaveOf(entry: StoredOutboxEntry, itemId: string): boolean {
  const isSave = itemSaveTypes.includes(entry.change.type);
  return entry.refusal !== null && isSave && toItemId(entry) === itemId;
}

function isCreation(
  change: OutboxChange
): change is Extract<OutboxChange, { type: 'createTask' | 'createRoutine' }> {
  return change.type === 'createTask' || change.type === 'createRoutine';
}

function isRunRecord(
  change: OutboxChange
): change is Extract<OutboxChange, { type: 'recordRunStart' | 'recordRunEnd' }> {
  return change.type === 'recordRunStart' || change.type === 'recordRunEnd';
}
