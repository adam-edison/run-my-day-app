import { isOrderChanged, toIds, toItemOrder, toOrderedItems } from '../change/item-changes.helpers';
import { type Routine, routineNameSchema } from '../routine/routine.domain';
import { toEntryDrafts } from './entry-draft.helpers';
import type { RoutineDraftChange } from './routine-draft-changes.domain';
import type { EntryDraft, RoutineDraft } from './routine-editor.domain';

export function toRoutineDraft({ name, entries }: Routine): RoutineDraft {
  return { name, entries: toEntryDrafts(entries) };
}

export function toRoutineDraftChange(
  before: RoutineDraft,
  after: RoutineDraft
): RoutineDraftChange {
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

export function hasEntryChange({ added, deletedKeys, order }: RoutineDraftChange): boolean {
  return added.length + deletedKeys.length > 0 || order !== undefined;
}

export function hasRoutineDraftChange(change: RoutineDraftChange): boolean {
  return change.name !== undefined || hasEntryChange(change);
}

export function applyRoutineDraftChange(
  draft: RoutineDraft,
  { name = draft.name, added, deletedKeys, order }: RoutineDraftChange
): RoutineDraft {
  const before = draft.entries.map(toIdentified);
  const existingIds = toIds(before);
  const kept = before.filter(({ id }) => !deletedKeys.includes(id));
  const newEntries = added.map(toIdentified).filter(({ id }) => !existingIds.includes(id));
  const ordered = toOrderedItems(before, [...kept, ...newEntries], order);
  return { name, entries: ordered.map(({ entry }) => entry) };
}

export function mergeRoutineDrafts(
  base: RoutineDraft,
  own: RoutineDraft,
  latest: RoutineDraft
): RoutineDraft {
  const ownChange = toRoutineDraftChange(base, own);
  return applyRoutineDraftChange(latest, ownChange);
}

export function keepTypedName(saved: RoutineDraft, typed: RoutineDraft): RoutineDraft {
  const sentName = routineNameSchema.safeParse(typed.name).data;
  return saved.name === sentName ? { ...saved, name: typed.name } : saved;
}

function toIdentified(entry: EntryDraft) {
  return { id: entry.key, entry };
}
