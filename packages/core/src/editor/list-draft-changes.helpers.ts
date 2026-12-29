import {
  isOrderChanged,
  toChangedFields,
  toIds,
  toItemOrder,
  toOrderedItems,
} from '../change/item-changes.helpers';
import { isAnnouncementOn } from '../task/announcement-setting.helpers';
import { rebaseDrafts } from './draft-rebase.helpers';
import type { EditorDrafts, KeyedDraft } from './editor.domain';
import type { ListDraft, ListDraftChange, ListFields, ListSaveRequest } from './list-draft.domain';

export function toListDraftChange<Entry extends KeyedDraft>(
  before: ListDraft<Entry>,
  after: ListDraft<Entry>
): ListDraftChange<Entry> {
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

export function hasListDraftChange<Entry extends KeyedDraft>(
  change: ListDraftChange<Entry>
): boolean {
  const { added: _added, deletedKeys: _deletedKeys, order: _order, ...fields } = change;
  return Object.keys(fields).length > 0 || hasEntryChange(change);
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
  { added, deletedKeys, order, ...fields }: ListDraftChange<Entry>
): ListDraft<Entry> {
  const before = draft.entries.map(toIdentified);
  const existingIds = toIds(before);
  const kept = before.filter(({ id }) => !deletedKeys.includes(id));
  const newEntries = added.map(toIdentified).filter(({ id }) => !existingIds.includes(id));
  const ordered = toOrderedItems(before, [...kept, ...newEntries], order);
  return { ...draft, ...fields, entries: ordered.map(({ entry }) => entry) };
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
  const { added, deletedKeys, order, ...fields } = change;
  const addedEntries = added.map(toEntryRequest);
  const changes = { added: addedEntries, deletedIds: deletedKeys };
  const entryChanges = order === undefined ? changes : { ...changes, order };
  return {
    id,
    ...fields,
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

function toListFields({ name, announcesStart, announcesEnd }: ListFields): ListFields {
  return {
    name,
    announcesStart: isAnnouncementOn(announcesStart),
    announcesEnd: isAnnouncementOn(announcesEnd),
  };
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
