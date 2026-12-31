import type { StepTreeItem } from '../task/step-group.domain';
import { freshLoops, freshProgress } from '../task/step-loops.helpers';
import { toFlatSteps, toStepTree } from '../task/step-tree.helpers';
import type { StepDraft, StepGroupDraft, StepItem, StepPlace } from './step-draft.domain';
import type { TaskDraft } from './task-editor.domain';

export function toStepItems({ groups, steps }: Pick<TaskDraft, 'groups' | 'steps'>): StepItem[] {
  const identified = groups.map(group => ({ ...group, id: group.key }));
  return toStepTree(identified, steps).map(toDraftItem);
}

export function withStepItems(draft: TaskDraft, items: StepItem[]): TaskDraft {
  const { groups, steps } = toFlatSteps(items);
  return { ...draft, groups, steps };
}

export function toItemKey(item: StepItem): string {
  return item.type === 'group' ? item.group.key : item.step.key;
}

export function toItemSteps(item: StepItem): StepDraft[] {
  return item.type === 'group' ? item.items.flatMap(toItemSteps) : [item.step];
}

export function toInnerItems(item: StepItem): StepItem[] {
  return item.type === 'group' ? item.items : [];
}

export function toItemKeys(item: StepItem): string[] {
  const key = toItemKey(item);
  return [key, ...toInnerItems(item).flatMap(toItemKeys)];
}

export function toItemPlaces(items: StepItem[], places: StepItem[]): StepPlace[] {
  return places.flatMap(item => {
    const key = toItemKey(item);
    return toPlacesOf(items, key);
  });
}

export function toItemPath(items: StepItem[], key: string | null): StepItem[] {
  return items.flatMap(item => {
    if (toItemKey(item) === key) {
      return [item];
    }

    const innerItems = toInnerItems(item);
    const inner = toItemPath(innerItems, key);
    return inner.length === 0 ? [] : [item, ...inner];
  });
}

export function toTopmostItems(items: StepItem[], keys: string[]): StepItem[] {
  return items.flatMap(item => {
    const innerItems = toInnerItems(item);
    return hasKey(item, keys) ? [item] : toTopmostItems(innerItems, keys);
  });
}

export function toPlacesOf(
  items: StepItem[],
  key: string,
  groupKey: string | null = null
): StepPlace[] {
  return items.flatMap((item, index) => {
    const itemKey = toItemKey(item);
    const innerItems = toInnerItems(item);
    return itemKey === key ? [{ groupKey, index }] : toPlacesOf(innerItems, key, itemKey);
  });
}

export function withoutKeys(items: StepItem[], keys: string[]): StepItem[] {
  const kept = items.filter(item => !hasKey(item, keys));
  return kept.map(item =>
    item.type === 'group' ? { ...item, items: withoutKeys(item.items, keys) } : item
  );
}

export function withItemsAt(
  items: StepItem[],
  added: StepItem[],
  { groupKey, index }: StepPlace
): StepItem[] {
  if (groupKey === null) {
    return [...items.slice(0, index), ...added, ...items.slice(index)];
  }

  return items.map(item => {
    if (item.type === 'step') {
      return item;
    }

    const isPlace = item.group.key === groupKey;
    const place = { groupKey: isPlace ? null : groupKey, index };
    return { ...item, items: withItemsAt(item.items, added, place) };
  });
}

export function isPlaceAllowed(
  items: StepItem[],
  added: StepItem[],
  groupKey: string | null
): boolean {
  const outerLevels = toItemPath(items, groupKey).length;
  return outerLevels + Math.max(0, ...added.map(toLevelCount)) <= maxGroupLevels;
}

export function toPlainStep(step: StepDraft): StepDraft {
  if (step.groupId === null) {
    return step;
  }

  const progress = step.status === 'done' ? {} : { ...freshLoops, timeSpentSeconds: null };
  return { ...step, ...progress, groupId: null };
}

export function toFreshStep(step: StepDraft, key: string): StepDraft {
  return { ...step, ...freshProgress, key };
}

const maxGroupLevels = 2;

function toLevelCount(item: StepItem): number {
  return item.type === 'step' ? 0 : 1 + Math.max(0, ...item.items.map(toLevelCount));
}

function hasKey(item: StepItem, keys: string[]): boolean {
  const key = toItemKey(item);
  return keys.includes(key);
}

function toDraftItem(item: StepTreeItem<StepGroupDraft & { id: string }, StepDraft>): StepItem {
  if (item.type === 'step') {
    return item;
  }

  const { id: _id, ...group } = item.group;
  return { type: 'group', group, items: item.items.map(toDraftItem) };
}
