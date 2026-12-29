import { toSortedJson } from '../task/sorted-json.helpers';
import type {
  EntryListChanges,
  Identified,
  ItemChanges,
  ItemEdit,
  ItemOrder,
  OrderedItems,
} from './item-changes.domain';

export function isSameValue(first: unknown, second: unknown): boolean {
  const firstText = toSortedJson(first);
  const secondText = toSortedJson(second);
  return firstText === secondText;
}

export function toChangedFields<Fields extends object>(
  before: Fields,
  after: Fields
): Partial<Fields> {
  const keys = Object.keys(after) as (keyof Fields)[];
  const changedKeys = keys.filter(key => !isSameValue(before[key], after[key]));
  const changed = changedKeys.map(key => [key, after[key]]);
  return Object.fromEntries(changed) as Partial<Fields>;
}

export function toItemChanges<Item extends Identified>(
  before: Item[],
  after: Item[]
): ItemChanges<Item> {
  const beforeById = toItemsById(before);
  const afterIds = toIds(after);
  const added = after.filter(item => !beforeById.has(item.id));
  const changed = after.flatMap((item): ItemEdit<Item>[] => {
    const previous = beforeById.get(item.id);
    const fields = previous === undefined ? {} : toChangedFields(previous, item);
    const isChanged = Object.keys(fields).length > 0;
    return isChanged ? [{ ...fields, id: item.id } as ItemEdit<Item>] : [];
  });
  const deletedIds = toIds(before).filter(id => !afterIds.includes(id));
  return { added, changed, deletedIds };
}

export function hasItemChanges({
  added,
  changed,
  deletedIds,
}: ItemChanges<Identified, Identified>): boolean {
  return added.length + changed.length + deletedIds.length > 0;
}

export function joinItemEdits<Edit extends Identified>(older: Edit[], newer: Edit[]): Edit[] {
  const newerById = toItemsById(newer);
  const olderIds = toIds(older);
  const joined = older.map(edit => ({ ...edit, ...newerById.get(edit.id) }));
  const added = newer.filter(edit => !olderIds.includes(edit.id));
  return [...joined, ...added];
}

export function applyItemChanges<Item extends Identified>(
  items: Item[],
  { added, changed, deletedIds }: ItemChanges<Item, Identified>
): Item[] {
  const existingIds = toIds(items);
  const newItems = added.filter(item => !existingIds.includes(item.id));
  const editsById = toItemsById([...added, ...changed]);
  const kept = items.filter(item => !deletedIds.includes(item.id));
  return [...kept, ...newItems].map(item => ({ ...item, ...editsById.get(item.id) }));
}

export function applyEntryListChanges<Entry extends Identified>(
  saved: Entry[],
  { order, ...changes }: EntryListChanges<Entry>
): Entry[] {
  const entries = applyItemChanges(saved, { ...changes, changed: [] });
  return toOrderedItems(saved, entries, order);
}

export function toItemOrder(beforeIds: string[], afterIds: string[]): ItemOrder {
  const keptBefore = beforeIds.filter(id => afterIds.includes(id));
  const keptAfter = afterIds.filter(id => beforeIds.includes(id));
  return { ids: afterIds, isReordered: !isSameValue(keptBefore, keptAfter) };
}

export function isOrderChanged({ ids, isReordered }: ItemOrder, beforeIds: string[]): boolean {
  return isReordered || ids.some(id => !beforeIds.includes(id));
}

export function toOrderedItems<Item extends Identified>(
  before: Identified[],
  after: Item[],
  order: ItemOrder | undefined
): Item[] {
  const beforeIds = toIds(before);
  const afterIds = toIds(after);
  const keptIds = beforeIds.filter(id => afterIds.includes(id));
  const addedIds = afterIds.filter(id => !beforeIds.includes(id));
  const orderedIds = toOrderedIds({ keptIds, addedIds, order });
  return orderedIds.flatMap(id => after.filter(item => item.id === id));
}

export function toIds(items: Identified[]): string[] {
  return items.map(item => item.id);
}

export function toItemsById<Item extends Identified>(items: Item[]): Map<string, Item> {
  const pairs = items.map(item => [item.id, item] as const);
  return new Map(pairs);
}

function toOrderedIds({ keptIds, addedIds, order }: OrderedItems): string[] {
  const allIds = [...keptIds, ...addedIds];
  const sentIds = order?.ids.filter(id => allIds.includes(id)) ?? [];
  const placed = order?.isReordered
    ? withMissingIds(sentIds, keptIds)
    : withMissingIds(keptIds, sentIds);
  const unplaced = addedIds.filter(id => !placed.includes(id));
  return [...placed, ...unplaced];
}

function withMissingIds(ids: string[], source: string[]): string[] {
  return source.reduce((placed, id, index) => {
    if (placed.includes(id)) {
      return placed;
    }

    const idAbove = source[index - 1];
    const place = idAbove === undefined ? 0 : placed.indexOf(idAbove) + 1;
    return [...placed.slice(0, place), id, ...placed.slice(place)];
  }, ids);
}
