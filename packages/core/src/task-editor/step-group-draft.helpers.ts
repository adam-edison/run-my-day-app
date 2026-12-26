import { defaultStepWaitForDone } from '../task/step-limits.domain';
import { freshProgress } from '../task/step-loops.helpers';
import type { NewStepItem, StepGroupDraft, StepItem, StepPlace } from './step-draft.domain';
import {
  toItemKey,
  toItemSteps,
  toPlainStep,
  toStepItems,
  withItemsAt,
  withoutKeys,
  withStepItems,
} from './step-items.helpers';
import type { TaskDraft } from './task-editor.domain';

export function addStepItem(
  draft: TaskDraft,
  added: NewStepItem,
  place: StepPlace | null
): TaskDraft {
  const items = toStepItems(draft);
  const end = { groupKey: null, index: items.length };
  const item = toAddedItem(added);
  const withAdded = withItemsAt(items, [item], place ?? end);
  return withStepItems(draft, withAdded);
}

export function isGroupingAllowed(
  draft: Pick<TaskDraft, 'groups' | 'steps'>,
  selectedKeys: string[]
): boolean {
  const items = toStepItems(draft);
  const selectedIndexes = items.flatMap((item, index) =>
    item.type === 'step' && selectedKeys.includes(item.step.key) ? [index] : []
  );
  const [first = 0] = selectedIndexes;
  const isEveryKeyPlain = selectedIndexes.length === selectedKeys.length;
  const isContiguous = selectedIndexes.every((index, position) => index === first + position);
  return selectedKeys.length > 0 && isEveryKeyPlain && isContiguous;
}

export function groupStepDrafts(
  draft: TaskDraft,
  selectedKeys: string[],
  groupKey: string
): TaskDraft {
  if (!isGroupingAllowed(draft, selectedKeys)) {
    return draft;
  }

  const items = toStepItems(draft);
  const itemKeys = items.map(toItemKey);
  const index = itemKeys.findIndex(key => selectedKeys.includes(key));
  const selected = items.slice(index, index + selectedKeys.length);
  const steps = selected.flatMap(toItemSteps).map(step => ({ ...step, groupId: groupKey }));
  const item: StepItem = { type: 'group', group: toNewGroup(draft.groups, groupKey), steps };
  const remaining = withoutKeys(items, selectedKeys);
  return withStepItems(draft, [...remaining.slice(0, index), item, ...remaining.slice(index)]);
}

export function ungroupDrafts(draft: TaskDraft, groupKeys: string[]): TaskDraft {
  const items = toStepItems(draft).flatMap((item): StepItem[] =>
    item.type === 'group' && groupKeys.includes(item.group.key)
      ? item.steps.map(step => ({ type: 'step', step: toPlainStep(step) }))
      : [item]
  );
  return withStepItems(draft, items);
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
    return { type: 'group', group: { key, name, loopCount, position: 0 }, steps: [] };
  }

  const { type, ...fields } = added;
  const waitForDone = defaultStepWaitForDone;
  return { type, step: { ...fields, waitForDone, ...freshProgress, groupId: null } };
}

function toNewGroup(groups: StepGroupDraft[], key: string): StepGroupDraft {
  const numbers = groups.map(group => Number(/^Group (\d+)$/.exec(group.name)?.[1] ?? 0));
  return { key, name: `Group ${Math.max(0, ...numbers) + 1}`, loopCount: 1, position: 0 };
}
