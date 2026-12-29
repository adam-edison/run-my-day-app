import {
  isOrderChanged,
  toChangedFields,
  toIds,
  toItemOrder,
  toOrderedItems,
} from '../change/item-changes.helpers';
import { rebaseDrafts } from './draft-rebase.helpers';
import type { EditorDrafts, KeyedDraft } from './editor.domain';
import type { ListDraft, ListDraftChange, ListFields, ListSaveRequest } from './list-draft.domain';

export function toListDraftChange<Entry extends KeyedDraft, Fields extends ListFields>(
  before: ListDraft<Entry, Fields>,
  after: ListDraft<Entry, Fields>
): ListDraftChange<Entry, Fields> {
  const keysBefore = before.entries.map(entry => entry.key);
  const keysAfter = after.entries.map(entry => entry.key);
  const added = after.entries.filter(entry => !keysBefore.includes(entry.key));
  const deletedKeys = keysBefore.filter(key => !keysAfter.includes(key));
  const order = toItemOrder(keysBefore, keysAfter);
  const fieldsBefore = toListFields(before);
  const fieldsAfter = toListFields(after);
  return {
    ...toChangedFields(fieldsBefore, fieldsAfter),
    added,
    deletedKeys,
    ...(isOrderChanged(order, keysBefore) ? { order } : {}),
  };
}

export function hasListDraftChange<Entry extends KeyedDraft, Fields extends ListFields>(
  change: ListDraftChange<Entry, Fields>
): boolean {
  const { added: _added, deletedKeys: _deletedKeys, order: _order, ...fields } = change;
  return Object.keys(fields).length > 0 || hasEntryChange(change);
}

export function hasUnsentListChange<Entry extends KeyedDraft, Fields extends ListFields>({
  savedDraft,
  sentDraft,
  draft,
}: EditorDrafts<ListDraft<Entry, Fields>>): boolean {
  const change = toListDraftChange(savedDraft, draft);
  return sentDraft !== null || hasListDraftChange(change);
}

export function applyListDraftChange<Entry extends KeyedDraft, Fields extends ListFields>(
  draft: ListDraft<Entry, Fields>,
  { added, deletedKeys, order, ...fields }: ListDraftChange<Entry, Fields>
): ListDraft<Entry, Fields> {
  const before = draft.entries.map(toIdentified);
  const existingIds = toIds(before);
  const kept = before.filter(({ id }) => !deletedKeys.includes(id));
  const newEntries = added.map(toIdentified).filter(({ id }) => !existingIds.includes(id));
  const ordered = toOrderedItems(before, [...kept, ...newEntries], order);
  return { ...draft, ...fields, entries: ordered.map(({ entry }) => entry) };
}

export function mergeListDrafts<Entry extends KeyedDraft, Fields extends ListFields>(
  base: ListDraft<Entry, Fields>,
  own: ListDraft<Entry, Fields>,
  latest: ListDraft<Entry, Fields>
): ListDraft<Entry, Fields> {
  const ownChange = toListDraftChange(base, own);
  return applyListDraftChange(latest, ownChange);
}

export function rebaseListDrafts<Entry extends KeyedDraft, Fields extends ListFields>(
  drafts: EditorDrafts<ListDraft<Entry, Fields>>,
  saved: ListDraft<Entry, Fields>
): EditorDrafts<ListDraft<Entry, Fields>> {
  const latest = keepTypedName(saved, drafts.savedDraft);
  return rebaseDrafts(drafts, latest, mergeListDrafts);
}

export function toListSaveRequest<
  Entry extends KeyedDraft,
  Fields extends ListFields,
  EntryRequest,
>(
  id: string,
  { savedDraft, sentDraft, draft }: EditorDrafts<ListDraft<Entry, Fields>>,
  toEntryRequest: (entry: Entry) => EntryRequest
): ListSaveRequest<EntryRequest, Fields> {
  const change = toListDraftChange(savedDraft, sentDraft ?? draft);
  const { added, deletedKeys, order, ...fields } = change;
  const addedEntries = added.map(toEntryRequest);
  const changes = { added: addedEntries, deletedIds: deletedKeys };
  const entryChanges = order === undefined ? changes : { ...changes, order };
  return {
    ...(fields as unknown as Partial<Fields>),
    id,
    ...(hasEntryChange(change) ? { entryChanges } : {}),
  };
}

function hasEntryChange<Entry extends KeyedDraft, Fields extends ListFields>({
  added,
  deletedKeys,
  order,
}: ListDraftChange<Entry, Fields>): boolean {
  return added.length + deletedKeys.length > 0 || order !== undefined;
}

function toListFields<Entry extends KeyedDraft, Fields extends ListFields>({
  entries: _entries,
  ...fields
}: ListDraft<Entry, Fields>): Fields {
  return fields as unknown as Fields;
}

function keepTypedName<Entry extends KeyedDraft, Fields extends ListFields>(
  saved: ListDraft<Entry, Fields>,
  typed: ListDraft<Entry, Fields>
): ListDraft<Entry, Fields> {
  return saved.name === typed.name.trim() ? { ...saved, name: typed.name } : saved;
}

function toIdentified<Entry extends KeyedDraft>(entry: Entry) {
  return { id: entry.key, entry };
}
