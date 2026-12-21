import { defaultStepLoopCount, defaultStepWaitForDone } from '../task/step-limits.domain';
import { freshProgress } from '../task/step-loops.helpers';
import { defaultStepEstimateSeconds } from '../task/task.domain';
import type { StepDraft, StepGroupDraft, StepItem, StepPlace } from './step-draft.domain';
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

export function addGroupDraft(draft: TaskDraft, groupKey: string, stepKey: string): TaskDraft {
  const step = toNewStep(stepKey, draft.steps.length);
  const group = toNewGroup(draft.groups, groupKey);
  const steps = [{ ...step, groupId: groupKey }];
  return withStepItems(draft, [...toStepItems(draft), { type: 'group', group, steps }]);
}

export function insertStepAt(draft: TaskDraft, key: string, place: StepPlace): TaskDraft {
  const items = toStepItems(draft);
  const step = toNewStep(key, 0);
  const inserted = withItemsAt(items, [{ type: 'step', step }], place);
  const withInserted = withStepItems(draft, inserted);
  const steps = withInserted.steps.map((candidate, index) =>
    candidate.key === key ? { ...candidate, title: toStepTitle(index) } : candidate
  );
  return { ...withInserted, steps };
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

function toStepTitle(index: number): string {
  return `Step ${index + 1}`;
}

function toNewStep(key: string, index: number): StepDraft {
  return {
    key,
    title: toStepTitle(index),
    estimateSeconds: defaultStepEstimateSeconds,
    loopCount: defaultStepLoopCount,
    waitForDone: defaultStepWaitForDone,
    ...freshProgress,
    groupId: null,
  };
}

function toNewGroup(groups: StepGroupDraft[], key: string): StepGroupDraft {
  const numbers = groups.map(group => Number(/^Group (\d+)$/.exec(group.name)?.[1] ?? 0));
  return { key, name: `Group ${Math.max(0, ...numbers) + 1}`, loopCount: 1, position: 0 };
}
