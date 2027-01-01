import { toCopiedStartSounds } from '../task/start-sound.helpers';
import type { StepItem, StepPasteInput, StepPastePosition, StepPlace } from './step-draft.domain';
import {
  isPlaceAllowed,
  toFreshStep,
  toPlacesOf,
  toStepItems,
  toTopmostItems,
  withItemsAt,
  withStepItems,
} from './step-items.helpers';
import { toJoinedItems } from './step-joins.helpers';
import type { TaskDraft } from './task-editor.domain';

export function toCopiedItems(
  draft: Pick<TaskDraft, 'groups' | 'steps'>,
  selectedKeys: string[]
): StepItem[] {
  const items = toStepItems(draft);
  return toTopmostItems(items, selectedKeys);
}

export function isPasteAllowed(
  draft: Pick<TaskDraft, 'groups' | 'steps'>,
  copiedItems: StepItem[],
  position: StepPastePosition
): boolean {
  const items = toStepItems(draft);
  const places = toPastePlaces(draft, position);
  return places.some(({ groupKey }) => isPlaceAllowed(items, copiedItems, groupKey));
}

export function pasteItems(
  draft: TaskDraft,
  { position, copiedItems, toKey }: StepPasteInput
): TaskDraft {
  const [place] = toPastePlaces(draft, position);

  if (place === undefined || !isPasteAllowed(draft, copiedItems, position)) {
    return draft;
  }

  const items = toStepItems(draft);
  const pasted = copiedItems.map(item => toPastedItem(item, null, toKey));
  const joined = toJoinedItems(items, pasted, place.groupKey);
  const withPasted = withItemsAt(items, joined, place);
  return withStepItems(draft, withPasted);
}

function toPastePlaces(
  draft: Pick<TaskDraft, 'groups' | 'steps'>,
  position: StepPastePosition
): StepPlace[] {
  const items = toStepItems(draft);

  if (position.type === 'end') {
    return [{ groupKey: null, index: items.length }];
  }

  const places = toPlacesOf(items, position.key);
  const offset = position.type === 'before' ? 0 : 1;
  return places.map(place => ({ ...place, index: place.index + offset }));
}

function toPastedItem(item: StepItem, groupKey: string | null, toKey: () => string): StepItem {
  const key = toKey();

  if (item.type === 'step') {
    const step = toFreshStep(item.step, key);
    const copied = toCopiedStartSounds(item.step, key, toKey);
    return { type: 'step', step: { ...step, ...copied, groupId: groupKey } };
  }

  const group = { ...item.group, key, parentGroupId: groupKey ?? undefined };
  return { type: 'group', group, items: item.items.map(inner => toPastedItem(inner, key, toKey)) };
}
