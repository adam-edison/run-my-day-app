import { isOrderChanged, toIds, toItemOrder, toOrderedItems } from '../change/item-changes.helpers';
import { rebaseDrafts } from './draft-rebase.helpers';
import type { EditorDrafts, KeyedDraft } from './editor.domain';
import type { ListDraft, ListDraftChange, ListSaveRequest } from './list-draft.domain';

export function toListDraftChange<Entry extends KeyedDraft>(
  before: ListDraft<Entry>,
  after: ListDraft<Entry>
): ListDraftChange<Entry> {
  const keysBefore = before.entries.map(entry => entry.key);
  const keysAfter = after.entries.map(entry => entry.key);
  const added = after.entries.filter(entry => !keysBefore.includes(entry.key));
  const deletedKeys = keysBefore.filter(key => !keysAfter.includes(key));
  const order = toItemOrder(keysBefore, keysAfter);
  return {
    ...(before.name === after.name ? {} : { name: after.name }),
    added,
    deletedKeys,
    ...(isOrderChanged(order, keysBefore) ? { order } : {}),
  };
}

export function hasListDraftChange<Entry extends KeyedDraft>(
  change: ListDraftChange<Entry>
): boolean {
  return change.name !== undefined || hasEntryChange(change);
}

export function hasUnsentListChange<Entry extends KeyedDraft>({
  savedDraft,
  sentDraft,
  draft,
}: EditorDrafts<ListDraft<Entry>>): boolean {
  const change = toListDraftChange(savedDraft, draft);
  return sentDraft !== null || hasListDraftChange(change);
}

export function applyListDraftChange<Entry extends KeyedDraft>(
  draft: ListDraft<Entry>,
  { name = draft.name, added, deletedKeys, order }: ListDraftChange<Entry>
): ListDraft<Entry> {
  const before = draft.entries.map(toIdentified);
  const existingIds = toIds(before);
  const kept = before.filter(({ id }) => !deletedKeys.includes(id));
  const newEntries = added.map(toIdentified).filter(({ id }) => !existingIds.includes(id));
  const ordered = toOrderedItems(before, [...kept, ...newEntries], order);
  return { name, entries: ordered.map(({ entry }) => entry) };
}

export function mergeListDrafts<Entry extends KeyedDraft>(
  base: ListDraft<Entry>,
  own: ListDraft<Entry>,
  latest: ListDraft<Entry>
): ListDraft<Entry> {
  const ownChange = toListDraftChange(base, own);
  return applyListDraftChange(latest, ownChange);
}

export function rebaseListDrafts<Entry extends KeyedDraft>(
  drafts: EditorDrafts<ListDraft<Entry>>,
  saved: ListDraft<Entry>
): EditorDrafts<ListDraft<Entry>> {
  const latest = keepTypedName(saved, drafts.savedDraft);
  return rebaseDrafts(drafts, latest, mergeListDrafts);
}

export function toListSaveRequest<Entry extends KeyedDraft, EntryRequest>(
  id: string,
  { savedDraft, sentDraft, draft }: EditorDrafts<ListDraft<Entry>>,
  toEntryRequest: (entry: Entry) => EntryRequest
): ListSaveRequest<EntryRequest> {
  const change = toListDraftChange(savedDraft, sentDraft ?? draft);
  const { name, added, deletedKeys, order } = change;
  const addedEntries = added.map(toEntryRequest);
  const changes = { added: addedEntries, deletedIds: deletedKeys };
  const entryChanges = order === undefined ? changes : { ...changes, order };
  return {
    id,
    ...(name === undefined ? {} : { name }),
    ...(hasEntryChange(change) ? { entryChanges } : {}),
  };
}

function hasEntryChange<Entry extends KeyedDraft>({
  added,
  deletedKeys,
  order,
}: ListDraftChange<Entry>): boolean {
  return added.length + deletedKeys.length > 0 || order !== undefined;
}

function keepTypedName<Entry extends KeyedDraft>(
  saved: ListDraft<Entry>,
  typed: ListDraft<Entry>
): ListDraft<Entry> {
  return saved.name === typed.name.trim() ? { ...saved, name: typed.name } : saved;
}

function toIdentified<Entry extends KeyedDraft>(entry: Entry) {
  return { id: entry.key, entry };
}
