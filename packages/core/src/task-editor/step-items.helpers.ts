import { toPlacedGroups } from '../task/step-group-rules.helpers';
import { freshLoops, freshProgress, toGroupRound } from '../task/step-loops.helpers';
import type { StepDraft, StepGroupDraft, StepItem, StepPlace } from './step-draft.domain';
import type { TaskDraft } from './task-editor.domain';

export function toStepItems({ groups, steps }: Pick<TaskDraft, 'groups' | 'steps'>): StepItem[] {
  const identified = groups.map(group => ({ ...group, id: group.key }));
  const placed = toPlacedGroups(identified, steps);
  const items = steps.flatMap((step, index): StepItem[] => {
    const starting = placed.filter(group => group.position === index);
    const groupItems = starting.map(({ id: _id, ...group }) => toGroupItem(group, steps));
    return step.groupId === null ? [...groupItems, { type: 'step', step }] : groupItems;
  });
  const last = placed.filter(group => group.position >= steps.length);
  return [...items, ...last.map(({ id: _id, ...group }) => toGroupItem(group, []))];
}

export function withStepItems(draft: TaskDraft, items: StepItem[]): TaskDraft {
  const steps = items.flatMap(toItemSteps);
  const groups = items.flatMap((item, index) => {
    const stepsBefore = items.slice(0, index).flatMap(toItemSteps);
    return item.type === 'group' ? [{ ...item.group, position: stepsBefore.length }] : [];
  });
  return { ...draft, groups, steps };
}

export function toItemKey(item: StepItem): string {
  return item.type === 'group' ? item.group.key : item.step.key;
}

export function toItemSteps(item: StepItem): StepDraft[] {
  return item.type === 'group' ? item.steps : [item.step];
}

export function toPlacesOf(items: StepItem[], key: string): StepPlace[] {
  return items.flatMap((item, index): StepPlace[] => {
    const itemKey = toItemKey(item);

    if (itemKey === key) {
      return [{ groupKey: null, index }];
    }

    const steps = toItemSteps(item);
    const stepIndex = steps.findIndex(step => step.key === key);
    return stepIndex === -1 ? [] : [{ groupKey: itemKey, index: stepIndex }];
  });
}

export function withoutKeys(items: StepItem[], keys: string[]): StepItem[] {
  return items
    .filter(item => !hasKey(item, keys))
    .map(item =>
      item.type === 'group'
        ? { ...item, steps: item.steps.filter(step => !keys.includes(step.key)) }
        : item
    );
}

export function withItemsAt(items: StepItem[], added: StepItem[], place: StepPlace): StepItem[] {
  if (place.groupKey === null) {
    const plain = added.map(toPlainItem);
    return [...items.slice(0, place.index), ...plain, ...items.slice(place.index)];
  }

  const addedSteps = added.flatMap(toItemSteps);
  return items.map(item => {
    if (item.type === 'step' || item.group.key !== place.groupKey) {
      return item;
    }

    const joined = addedSteps.map(step => toJoinedStep(step, item));
    const steps = [
      ...item.steps.slice(0, place.index),
      ...joined,
      ...item.steps.slice(place.index),
    ];
    return { ...item, steps };
  });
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

function hasKey(item: StepItem, keys: string[]): boolean {
  const key = toItemKey(item);
  return keys.includes(key);
}

function toJoinedStep(step: StepDraft, { group, steps }: StepItem & { type: 'group' }): StepDraft {
  if (step.groupId === group.key || step.status === 'done') {
    return { ...step, groupId: group.key };
  }

  const finishedRounds = toGroupRound(steps, group.loopCount);
  return { ...toPlainStep(step), groupId: group.key, finishedRounds };
}

function toPlainItem(item: StepItem): StepItem {
  return item.type === 'step' ? { type: 'step', step: toPlainStep(item.step) } : item;
}

function toGroupItem(group: StepGroupDraft, steps: StepDraft[]): StepItem {
  return { type: 'group', group, steps: steps.filter(step => step.groupId === group.key) };
}
