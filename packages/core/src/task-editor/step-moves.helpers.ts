import type {
  StepGroupDrop,
  StepItem,
  StepMove,
  StepMovePlaces,
  StepPlace,
} from './step-draft.domain';
import {
  toItemKey,
  toItemSteps,
  toPlacesOf,
  toStepItems,
  withItemsAt,
  withoutKeys,
  withStepItems,
} from './step-items.helpers';
import type { TaskDraft } from './task-editor.domain';

const groupEndSuffix = ':end';

export function toGroupEndKey(groupKey: string): string {
  return `${groupKey}${groupEndSuffix}`;
}

export function moveDraftItem(draft: TaskDraft, key: string, place: StepPlace): TaskDraft {
  const items = toStepItems(draft);
  const moving = findItems(items, key);

  const isGroupGone =
    place.groupKey !== null && !draft.groups.some(group => group.key === place.groupKey);

  if (moving.length === 0 || isGroupGone) {
    return draft;
  }

  const remaining = withoutKeys(items, [key]);
  const moved = withItemsAt(remaining, moving, place);
  return withStepItems(draft, moved);
}

export function toMovePlaces(
  draft: Pick<TaskDraft, 'groups' | 'steps'>,
  { key, openGroupKeys }: StepMove
): StepMovePlaces {
  const items = toStepItems(draft);
  const [place] = toPlacesOf(items, key);

  if (place === undefined) {
    return { up: null, down: null };
  }

  if (place.groupKey !== null) {
    return toPlacesFromGroup(items, place);
  }

  const enterableKeys = items[place.index]?.type === 'group' ? [] : openGroupKeys;
  const above = items[place.index - 1];
  const below = items[place.index + 1];
  const up = isOpenGroup(above, enterableKeys)
    ? { groupKey: above.group.key, index: above.steps.length }
    : { groupKey: null, index: place.index - 1 };
  const down = isOpenGroup(below, enterableKeys)
    ? { groupKey: below.group.key, index: 0 }
    : { groupKey: null, index: place.index + 1 };
  return { up: above === undefined ? null : up, down: below === undefined ? null : down };
}

export function toDropPlace(
  draft: Pick<TaskDraft, 'groups' | 'steps'>,
  key: string,
  rowKeys: string[]
): StepPlace {
  const allItems = toStepItems(draft);
  const items = withoutKeys(allItems, [key]);
  const [moving] = findItems(allItems, key);
  const ownSteps = moving?.type === 'group' ? moving.steps.map(step => step.key) : [];
  const dropIndex = rowKeys.indexOf(key);
  const ownEndKey = toGroupEndKey(key);
  const ownKeys = [...ownSteps, ownEndKey];
  const before = rowKeys.slice(0, dropIndex).filter(rowKey => !ownKeys.includes(rowKey));
  const after = rowKeys.slice(dropIndex + 1);
  const previousKey = before.filter(rowKey => hasRow(items, rowKey)).at(-1);

  if (previousKey === undefined) {
    return { groupKey: null, index: 0 };
  }

  const openGroup = items.find(item => {
    const itemKey = toItemKey(item);
    const endKey = toGroupEndKey(itemKey);
    return before.includes(itemKey) && after.includes(endKey);
  });

  if (openGroup === undefined) {
    return { groupKey: null, index: toIndexAfter(items, previousKey) };
  }

  const groupKey = toItemKey(openGroup);
  const index = toItemSteps(openGroup).filter(step => before.includes(step.key)).length;
  const groupIndex = items.indexOf(openGroup);
  const outerIndex = index === 0 ? groupIndex : groupIndex + 1;
  return moving?.type === 'group' ? { groupKey: null, index: outerIndex } : { groupKey, index };
}

export function toGroupDropPlace(
  draft: Pick<TaskDraft, 'groups' | 'steps'>,
  key: string,
  { groupKey, isOpen }: StepGroupDrop
): StepPlace {
  const otherSteps = draft.steps.filter(step => step.groupId === groupKey && step.key !== key);
  return { groupKey, index: isOpen ? 0 : otherSteps.length };
}

function toPlacesFromGroup(items: StepItem[], place: StepPlace) {
  const groupIndex = items.findIndex(item => toItemKey(item) === place.groupKey);
  const group = items[groupIndex];
  const lastIndex = group === undefined ? 0 : toItemSteps(group).length - 1;
  const up =
    place.index === 0
      ? { groupKey: null, index: groupIndex }
      : { groupKey: place.groupKey, index: place.index - 1 };
  const down =
    place.index === lastIndex
      ? { groupKey: null, index: groupIndex + 1 }
      : { groupKey: place.groupKey, index: place.index + 1 };
  return { up, down };
}

function hasRow(items: StepItem[], rowKey: string): boolean {
  return items.some(item => {
    const key = toItemKey(item);
    const stepKeys = toItemSteps(item).map(step => step.key);
    return [key, toGroupEndKey(key), ...stepKeys].includes(rowKey);
  });
}

function toIndexAfter(items: StepItem[], rowKey: string): number {
  const index = items.findIndex(item => {
    const key = toItemKey(item);
    return rowKey === key || rowKey === toGroupEndKey(key);
  });
  return index + 1;
}

function findItems(items: StepItem[], key: string): StepItem[] {
  return items.flatMap((item): StepItem[] => {
    const itemKey = toItemKey(item);

    if (itemKey === key) {
      return [item];
    }

    const steps = toItemSteps(item).filter(step => step.key === key);
    return steps.map(step => ({ type: 'step', step }));
  });
}

function isOpenGroup(
  item: StepItem | undefined,
  openGroupKeys: string[]
): item is StepItem & { type: 'group' } {
  return item?.type === 'group' && openGroupKeys.includes(item.group.key);
}
