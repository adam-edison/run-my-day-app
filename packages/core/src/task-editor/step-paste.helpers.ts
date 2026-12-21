import type { StepItem, StepPasteInput, StepPastePosition, StepPlace } from './step-draft.domain';
import {
  toFreshStep,
  toItemKey,
  toItemSteps,
  toPlacesOf,
  toStepItems,
  withItemsAt,
  withStepItems,
} from './step-items.helpers';
import type { TaskDraft } from './task-editor.domain';

export function toCopiedItems(
  draft: Pick<TaskDraft, 'groups' | 'steps'>,
  selectedKeys: string[]
): StepItem[] {
  return toStepItems(draft).flatMap((item): StepItem[] => {
    const itemKey = toItemKey(item);

    if (selectedKeys.includes(itemKey)) {
      return [item];
    }

    const steps = toItemSteps(item).filter(step => selectedKeys.includes(step.key));
    return steps.map(step => ({ type: 'step', step }));
  });
}

export function isPasteAllowed(
  draft: Pick<TaskDraft, 'groups' | 'steps'>,
  copiedItems: StepItem[],
  position: StepPastePosition
): boolean {
  const hasGroup = copiedItems.some(item => item.type === 'group');
  const places = toPastePlaces(draft, position);
  return places.some(({ groupKey }) => !hasGroup || groupKey === null);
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
  const pasted = copiedItems.map(item => toPastedItem(item, toKey));
  const withPasted = withItemsAt(items, pasted, place);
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

function toPastedItem(item: StepItem, toKey: () => string): StepItem {
  const key = toKey();

  if (item.type === 'step') {
    const step = toFreshStep(item.step, key);
    return { type: 'step', step: { ...step, groupId: null } };
  }

  const steps = item.steps.map(step => {
    const stepKey = toKey();
    const fresh = toFreshStep(step, stepKey);
    return { ...fresh, groupId: key };
  });
  return { type: 'group', group: { ...item.group, key }, steps };
}
