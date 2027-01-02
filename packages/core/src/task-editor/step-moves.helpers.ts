import type {
  StepItem,
  StepLanding,
  StepMove,
  StepMovePlaces,
  StepPlace,
} from './step-draft.domain';
import {
  isPlaceAllowed,
  toInnerItems,
  toItemKey,
  toItemPath,
  toPlacesOf,
  toStepItems,
  toTopmostItems,
  withItemsAt,
  withoutKeys,
  withStepItems,
} from './step-items.helpers';
import { toJoinedItems } from './step-joins.helpers';
import type { TaskDraft } from './task-editor.domain';

const groupEndSuffix = ':end';

export function toGroupEndKey(groupKey: string): string {
  return `${groupKey}${groupEndSuffix}`;
}

export function moveDraftItem(draft: TaskDraft, key: string, place: StepPlace): TaskDraft {
  const items = toStepItems(draft);
  const moving = toTopmostItems(items, [key]);
  const remaining = withoutKeys(items, [key]);
  const { groupKey } = place;
  const isGroupGone = groupKey !== null && toItemPath(remaining, groupKey).length === 0;

  if (moving.length === 0 || isGroupGone || !isPlaceAllowed(remaining, moving, groupKey)) {
    return draft;
  }

  const joined = toJoinedItems(items, moving, groupKey);
  const moved = withItemsAt(remaining, joined, place);
  return withStepItems(draft, moved);
}

export function isMoveAllowed(
  draft: Pick<TaskDraft, 'groups' | 'steps'>,
  key: string,
  { groupKey }: StepPlace
): boolean {
  const items = toStepItems(draft);
  const moving = toTopmostItems(items, [key]);
  return isPlaceAllowed(items, moving, groupKey);
}

export function toMovePlaces(
  draft: Pick<TaskDraft, 'groups' | 'steps'>,
  move: StepMove
): StepMovePlaces {
  const items = toStepItems(draft);
  const [up = null] = toPlacesAbove(items, move);
  const [down = null] = toPlacesBelow(items, move);
  return { up, down };
}

export function toLandingPlace(
  draft: Pick<TaskDraft, 'groups' | 'steps'>,
  key: string,
  { groupKey, aboveKeys, isLast }: StepLanding
): StepPlace {
  const allItems = toStepItems(draft);
  const items = withoutKeys(allItems, [key]);
  const siblings = toItemsInGroup(items, groupKey);
  const siblingKeys = siblings.map(toItemKey);
  const above = siblingKeys.filter(siblingKey => aboveKeys.includes(siblingKey));
  return { groupKey, index: isLast ? siblings.length : above.length };
}

function toPlacesAbove(items: StepItem[], move: StepMove): StepPlace[] {
  return toPlacesOf(items, move.key).flatMap(({ groupKey, index }) => {
    const above = toItemsInGroup(items, groupKey)[index - 1];

    if (above === undefined) {
      return groupKey === null ? [] : toPlacesOf(items, groupKey);
    }

    return isEntered(items, above, move)
      ? [{ groupKey: toItemKey(above), index: toInnerItems(above).length }]
      : [{ groupKey, index: index - 1 }];
  });
}

function toPlacesBelow(items: StepItem[], move: StepMove): StepPlace[] {
  return toPlacesOf(items, move.key).flatMap(({ groupKey, index }) => {
    const below = toItemsInGroup(items, groupKey)[index + 1];

    if (below === undefined) {
      const groupPlaces = groupKey === null ? [] : toPlacesOf(items, groupKey);
      return groupPlaces.map(place => ({ ...place, index: place.index + 1 }));
    }

    return isEntered(items, below, move)
      ? [{ groupKey: toItemKey(below), index: 0 }]
      : [{ groupKey, index: index + 1 }];
  });
}

function isEntered(
  items: StepItem[],
  neighbor: StepItem,
  { key, openGroupKeys }: StepMove
): boolean {
  const neighborKey = toItemKey(neighbor);
  const moving = toTopmostItems(items, [key]);
  const isOpen = neighbor.type === 'group' && openGroupKeys.includes(neighborKey);
  return isOpen && isPlaceAllowed(items, moving, neighborKey);
}

function toItemsInGroup(items: StepItem[], groupKey: string | null): StepItem[] {
  if (groupKey === null) {
    return items;
  }

  const group = toItemPath(items, groupKey).at(-1);
  return group === undefined ? [] : toInnerItems(group);
}
