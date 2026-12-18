import { defaultStepLoopCount, defaultStepWaitForDone } from '../task/step-limits.domain';
import { defaultStepEstimateSeconds } from '../task/task.domain';
import type { StepDraft, StepGroupDraft } from './step-draft.domain';
import type { TaskDraft } from './task-editor.domain';

export function addGroupDraft(draft: TaskDraft, groupKey: string, stepKey: string): TaskDraft {
  const group: StepGroupDraft = {
    key: groupKey,
    name: `Group ${toNextGroupNumber(draft.groups)}`,
    loopCount: 1,
  };
  const step: StepDraft = {
    key: stepKey,
    title: `Step ${draft.steps.length + 1}`,
    estimateSeconds: defaultStepEstimateSeconds,
    loopCount: defaultStepLoopCount,
    waitForDone: defaultStepWaitForDone,
    status: 'ready',
    groupId: groupKey,
  };
  return { ...draft, groups: [...draft.groups, group], steps: [...draft.steps, step] };
}

export function groupStepDrafts(
  draft: TaskDraft,
  selectedKeys: string[],
  groupKey: string
): TaskDraft {
  const selected = draft.steps.filter(step => selectedKeys.includes(step.key));
  if (selected.length === 0 || selected.some(step => step.groupId !== null)) return draft;
  const indexes = selected.map(step => draft.steps.indexOf(step)).sort((a, b) => a - b);
  if (!isContiguous(indexes)) return draft;
  const group: StepGroupDraft = {
    key: groupKey,
    name: `Group ${toNextGroupNumber(draft.groups)}`,
    loopCount: 1,
  };
  const selectedSet = new Set(selectedKeys);
  return {
    ...draft,
    groups: [...draft.groups, group],
    steps: draft.steps.map(step =>
      selectedSet.has(step.key) ? { ...step, groupId: groupKey } : step
    ),
  };
}

export function ungroupDrafts(draft: TaskDraft, groupKeys: string[]): TaskDraft {
  const removed = new Set(groupKeys);
  return {
    ...draft,
    groups: draft.groups.filter(group => !removed.has(group.key)),
    steps: draft.steps.map(step =>
      step.groupId !== null && removed.has(step.groupId) ? { ...step, groupId: null } : step
    ),
  };
}

export function deleteGroupDrafts(draft: TaskDraft, groupKeys: string[]): TaskDraft {
  const removed = new Set(groupKeys);
  const steps = draft.steps.filter(step => !(step.groupId !== null && removed.has(step.groupId)));
  if (steps.length === 0) return draft;
  return { ...draft, groups: draft.groups.filter(group => !removed.has(group.key)), steps };
}

export function deleteSelectedDrafts(draft: TaskDraft, selectedKeys: string[]): TaskDraft {
  const groupKeys = draft.groups
    .filter(group => selectedKeys.includes(group.key))
    .map(group => group.key);
  const withoutGroups = groupKeys.length > 0 ? deleteGroupDrafts(draft, groupKeys) : draft;
  const remainingSteps = withoutGroups.steps.filter(step => !selectedKeys.includes(step.key));
  if (remainingSteps.length === 0) return draft;
  return toCleanedGroups({ ...withoutGroups, steps: remainingSteps });
}

export function renameGroupDraft(draft: TaskDraft, groupKey: string, name: string): TaskDraft {
  const singleLineName = name.replace(/\s*[\r\n]+\s*/g, ' ');
  const groups = draft.groups.map(group =>
    group.key === groupKey ? { ...group, name: singleLineName } : group
  );
  return { ...draft, groups };
}

export function changeGroupLoopCountDraft(
  draft: TaskDraft,
  groupKey: string,
  loopCount: number
): TaskDraft {
  const groups = draft.groups.map(group =>
    group.key === groupKey ? { ...group, loopCount } : group
  );
  return { ...draft, groups };
}

export function toCleanedGroups(draft: TaskDraft): TaskDraft {
  const ids = draft.steps.flatMap(step => toGroupIdList(step.groupId));
  const used = new Set(ids);
  const groups = draft.groups.filter(group => used.has(group.key));
  return groups.length === draft.groups.length ? draft : { ...draft, groups };
}

function toNextGroupNumber(groups: StepGroupDraft[]): number {
  const numbers = groups.flatMap(group => toGroupNumber(group.name));
  const max = numbers.length === 0 ? 0 : Math.max(...numbers);
  return max + 1;
}

function toGroupNumber(name: string): number[] {
  const match = /^Group (\d+)$/.exec(name);
  if (match === null) {
    return [];
  }
  return [Number(match[1])];
}

function isContiguous(indexes: number[]): boolean {
  return indexes.every(
    (index, position) => position === 0 || index === (indexes[position - 1] ?? -2) + 1
  );
}

function toGroupIdList(groupId: string | null): string[] {
  return groupId === null ? [] : [groupId];
}
