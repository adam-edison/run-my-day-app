import type { OutboxChange, OutboxEntry, StoredOutboxEntry } from './sync.domain';

const creationTypes = [
  'createTask',
  'createRoutine',
  'createTaskView',
  'createPlaylist',
  'createBlock',
  'createLabel',
  'createOwnSound',
] as const;

const ANNOUNCEMENT_SETTINGS_ITEM_ID = 'announcement-settings';
const DEFAULT_SOUND_ITEM_ID = 'default-sound';

export function toItemId({ id, change }: OutboxEntry): string {
  if (isCreation(change)) {
    return id;
  }

  if (change.type === 'saveRunningDevice') {
    return change.request.deviceId;
  }

  if (change.type === 'saveAnnouncementSettings') {
    return ANNOUNCEMENT_SETTINGS_ITEM_ID;
  }

  if (change.type === 'saveDefaultSound') {
    return DEFAULT_SOUND_ITEM_ID;
  }

  return isRunRecord(change) ? change.request.runId : change.request.id;
}

export function isSentWithoutChangeId(change: OutboxChange): boolean {
  return isCreation(change) || isRunRecord(change) || change.type === 'recordPlay';
}

export function toSendableEntries(entries: StoredOutboxEntry[]): OutboxEntry[] {
  const sendable = entries.filter(entry => entry.refusal === null);
  return sendable.map(({ id, change }) => ({ id, change }));
}

export function hasWaitingChange(entries: StoredOutboxEntry[]): boolean {
  const sendable = toSendableEntries(entries);
  return sendable.some(({ change }) => change.type !== 'saveRunningDevice');
}

export function isChangedAgain(
  entries: StoredOutboxEntry[],
  { sentEntryId, itemId }: { sentEntryId: string; itemId: string }
): boolean {
  const others = entries.filter(entry => entry.id !== sentEntryId);
  return others.some(entry => toItemId(entry) === itemId);
}

export function findAllRefusedEntryIds(entries: StoredOutboxEntry[]): string[] {
  const refused = entries.filter(isKeptRefusal);
  return refused.map(entry => entry.id);
}

export function findRefusedEntryIds(entries: StoredOutboxEntry[], itemId: string): string[] {
  const refused = entries.filter(entry => isKeptRefusal(entry) && toItemId(entry) === itemId);
  return refused.map(entry => entry.id);
}

export function findDroppedUndoIds(entries: StoredOutboxEntry[], itemId: string): string[] {
  const dropped = entries.filter(entry => isDroppedUndo(entry) && toItemId(entry) === itemId);
  return dropped.map(entry => entry.id);
}

export function findUndoneRefusalIds(entries: StoredOutboxEntry[], undo: OutboxEntry): string[] {
  if (undo.change.type !== 'undoCompletion') {
    return [];
  }

  const { completionId } = undo.change.request;
  const isRefused = entries.some(({ id, refusal }) => id === completionId && refusal !== null);
  return isRefused ? [completionId, undo.id] : [];
}

export function findItemRefusals(entries: StoredOutboxEntry[], itemId: string): string[] {
  const itemEntries = entries.filter(entry => toItemId(entry) === itemId);
  const isWaiting = itemEntries.some(entry => entry.refusal === null);
  const refusals = itemEntries.flatMap(({ refusal }) => (refusal === null ? [] : [refusal]));
  return isWaiting ? [] : refusals;
}

export function findRefusedItemIds(entries: StoredOutboxEntry[]): string[] {
  const refused = entries.filter(isKeptRefusal);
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

function isKeptRefusal(entry: StoredOutboxEntry): boolean {
  return entry.refusal !== null && !isDroppedUndo(entry);
}

function isDroppedUndo({ change, refusal }: StoredOutboxEntry): boolean {
  return change.type === 'undoCompletion' && refusal === 'undoOutdated';
}

function isCreation(
  change: OutboxChange
): change is Extract<OutboxChange, { type: (typeof creationTypes)[number] }> {
  return creationTypes.some(type => type === change.type);
}

function isRunRecord(
  change: OutboxChange
): change is Extract<OutboxChange, { type: 'recordRunStart' | 'recordRunEnd' }> {
  return change.type === 'recordRunStart' || change.type === 'recordRunEnd';
}
