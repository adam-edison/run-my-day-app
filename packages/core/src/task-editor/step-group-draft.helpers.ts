import { defaultStepWaitForDone } from '../task/step-limits.domain';
import { freshProgress } from '../task/step-loops.helpers';
import type { NewStepItem, StepGroupDraft, StepItem, StepPlace } from './step-draft.domain';
import {
  isPlaceAllowed,
  toInnerItems,
  toItemKey,
  toItemPath,
  toItemPlaces,
  toPlacesOf,
  toStepItems,
  toTopmostItems,
  withItemsAt,
  withoutKeys,
  withStepItems,
} from './step-items.helpers';
import { toJoinedItems, toWrappedItem } from './step-joins.helpers';
import type { TaskDraft } from './task-editor.domain';

export function addStepItem(
  draft: TaskDraft,
  added: NewStepItem,
  place: StepPlace | null
): TaskDraft {
  const items = toStepItems(draft);
  const { groupKey, index } = toExistingPlace(items, place);
  const item = toAddedItem(added);

  if (!isPlaceAllowed(items, [item], groupKey)) {
    return draft;
  }

  const joined = toJoinedItems(items, [item], groupKey);
  const withAdded = withItemsAt(items, joined, { groupKey, index });
  return withStepItems(draft, withAdded);
}

export function toPlaceBelow(draft: Pick<TaskDraft, 'groups' | 'steps'>, key: string): StepPlace {
  const items = toStepItems(draft);
  const [place] = toPlacesOf(items, key);
  return place === undefined
    ? { groupKey: null, index: items.length }
    : { ...place, index: place.index + 1 };
}

export function isGroupPlaceAllowed(
  draft: Pick<TaskDraft, 'groups' | 'steps'>,
  { groupKey }: StepPlace
): boolean {
  const newGroup = toAddedItem({ type: 'group', key: '', name: '', loopCount: 1 });
  const items = toStepItems(draft);
  return isPlaceAllowed(items, [newGroup], groupKey);
}

export function isGroupingAllowed(
  draft: Pick<TaskDraft, 'groups' | 'steps'>,
  selectedKeys: string[]
): boolean {
  const items = toStepItems(draft);
  const selected = toTopmostItems(items, selectedKeys);
  const places = toItemPlaces(items, selected);
  const [first] = places;

  if (first === undefined) {
    return false;
  }

  const isNextToEachOther = places.every(
    ({ groupKey, index }, position) =>
      groupKey === first.groupKey && index === first.index + position
  );
  const wrapped = { type: 'group' as const, group: toNewGroup([], ''), items: selected };
  return isNextToEachOther && isPlaceAllowed(items, [wrapped], first.groupKey);
}

export function groupStepDrafts(
  draft: TaskDraft,
  selectedKeys: string[],
  groupKey: string
): TaskDraft {
  const items = toStepItems(draft);
  const selected = toTopmostItems(items, selectedKeys);
  const [place] = toItemPlaces(items, selected);

  if (place === undefined || !isGroupingAllowed(draft, selectedKeys)) {
    return draft;
  }

  const newGroup = toNewGroup(draft.groups, groupKey);
  const group = place.groupKey === null ? newGroup : { ...newGroup, parentGroupId: place.groupKey };
  const wrapped = selected.map(item => toWrappedItem(item, groupKey));
  const remaining = withoutKeys(items, selectedKeys);
  const grouped = withItemsAt(remaining, [{ type: 'group', group, items: wrapped }], place);
  return withStepItems(draft, grouped);
}

export function ungroupDrafts(draft: TaskDraft, groupKeys: string[]): TaskDraft {
  const items = toStepItems(draft);
  const ungrouped = toTopmostItems(items, groupKeys).reduce(withoutGroup, items);
  return withStepItems(draft, ungrouped);
}

export function deleteSelectedDrafts(draft: TaskDraft, selectedKeys: string[]): TaskDraft {
  const items = toStepItems(draft);
  const kept = withoutKeys(items, selectedKeys);
  const remaining = withStepItems(draft, kept);
  return remaining.steps.length === 0 ? draft : remaining;
}

export function renameGroupDraft(draft: TaskDraft, groupKey: string, name: string): TaskDraft {
  const singleLineName = name.replace(/\s*[\r\n]+\s*/g, ' ');
  return changeGroup(draft, groupKey, { name: singleLineName });
}

export function changeGroupLoopCountDraft(
  draft: TaskDraft,
  groupKey: string,
  loopCount: number
): TaskDraft {
  return changeGroup(draft, groupKey, { loopCount });
}

function toExistingPlace(items: StepItem[], place: StepPlace | null): StepPlace {
  const isGone =
    place !== null && place.groupKey !== null && toItemPath(items, place.groupKey).length === 0;
  return place === null || isGone ? { groupKey: null, index: items.length } : place;
}

function withoutGroup(items: StepItem[], ungrouped: StepItem): StepItem[] {
  const key = toItemKey(ungrouped);
  const innerItems = toInnerItems(ungrouped);
  const remaining = withoutKeys(items, [key]);
  return toPlacesOf(items, key).reduce((kept, place) => {
    const joined = toJoinedItems(items, innerItems, place.groupKey);
    return withItemsAt(kept, joined, place);
  }, remaining);
}

function changeGroup(
  draft: TaskDraft,
  groupKey: string,
  change: Partial<StepGroupDraft>
): TaskDraft {
  const groups = draft.groups.map(group =>
    group.key === groupKey ? { ...group, ...change } : group
  );
  return { ...draft, groups };
}

function toAddedItem(added: NewStepItem): StepItem {
  if (added.type === 'group') {
    const { key, name, loopCount } = added;
    return { type: 'group', group: { key, name, loopCount, position: 0 }, items: [] };
  }

  const { type, ...fields } = added;
  const waitForDone = defaultStepWaitForDone;
  return { type, step: { ...fields, waitForDone, ...freshProgress, groupId: null } };
}

function toNewGroup(groups: StepGroupDraft[], key: string): StepGroupDraft {
  const numbers = groups.map(group => Number(/^Group (\d+)$/.exec(group.name)?.[1] ?? 0));
  return { key, name: `Group ${Math.max(0, ...numbers) + 1}`, loopCount: 1, position: 0 };
}
