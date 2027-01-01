import type {
  EntryListChanges,
  Identified,
  ItemChanges,
  ItemOrder,
  SupersededOrder,
} from './item-changes.domain';
import { toIds, toItemsById } from './item-changes.helpers';

export function withoutFields<Value extends object>(value: Value, fields: string[]): Value {
  const left = Object.entries(value).filter(([field]) => !fields.includes(field));
  return Object.fromEntries(left) as Value;
}

export function withoutNewerItemChanges<Item extends Identified, Edit extends Identified>(
  older: ItemChanges<Item, Edit>,
  newer: ItemChanges<Item, Edit>
): ItemChanges<Item, Edit> {
  const settledIds = [...toIds(newer.added), ...newer.deletedIds];
  const newerEdits = toItemsById(newer.changed);
  const unsettled = older.added.filter(item => !settledIds.includes(item.id));
  const added = unsettled.map(item => ({ ...item, ...newerEdits.get(item.id) }));
  const edits = older.changed.filter(edit => !settledIds.includes(edit.id));
  const changed = edits.flatMap(edit => {
    const newerFields = Object.keys(newerEdits.get(edit.id) ?? {});
    const left = withoutFields(edit, newerFields);
    const hasFields = Object.keys(left).some(field => field !== 'id');
    return hasFields ? [{ ...left, id: edit.id }] : [];
  });
  const deletedIds = older.deletedIds.filter(id => !settledIds.includes(id));
  return { added, changed, deletedIds };
}

export function withoutNewerOrder({ older, newer, hasAddedItems }: SupersededOrder): {
  order?: ItemOrder;
} {
  if (newer?.isReordered) {
    return hasAddedItems ? { order: { ids: newer.ids, isReordered: false } } : {};
  }

  return older === undefined ? {} : { order: older };
}

export function withoutNewerEntryChanges<Entry extends Identified>(
  older: EntryListChanges<Entry>,
  newer: EntryListChanges<Entry>
): EntryListChanges<Entry> {
  const { added, deletedIds } = withoutNewerItemChanges(
    { ...older, changed: [] },
    { ...newer, changed: [] }
  );
  const hasAddedItems = added.length > 0;
  const order = withoutNewerOrder({ older: older.order, newer: newer.order, hasAddedItems });
  return { added, deletedIds, ...order };
}
