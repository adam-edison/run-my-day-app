import {
  findGroupingIssues,
  toGroupChain,
  toOrderedGroups,
  toParentByKey,
  toSharedChain,
} from '../task/grouping.helpers';
import { toStepListRows } from './group-draft.helpers';
import type { MoveDirection, StepDraft, StepListDraft, StepRange } from './task-editor.domain';

export function nudgeStepDraft(
  { steps, groups }: StepListDraft,
  key: string,
  direction: MoveDirection
): StepDraft[] {
  const parentByKey = toLiveParentByKey({ steps, groups });
  const index = steps.findIndex(step => step.key === key);
  const step = steps[index];
  const neighbor = steps[direction === 'up' ? index - 1 : index + 1];

  if (step === undefined) {
    return steps;
  }

  const chain = toGroupChain(step.groupKey, parentByKey);
  const neighborChain = toGroupChain(neighbor?.groupKey ?? null, parentByKey);
  const shared = toSharedChain(chain, neighborChain);

  if (chain.length > shared.length) {
    const parentKey = chain.at(-2) ?? null;
    return replaceGroupKey(steps, key, parentKey);
  }

  if (neighbor === undefined) {
    return steps;
  }

  const enteredKey = neighborChain[shared.length];
  return enteredKey === undefined
    ? swapSteps(steps, step, neighbor)
    : replaceGroupKey(steps, key, enteredKey);
}

export function dropStepDraft(
  { steps, groups }: StepListDraft,
  key: string,
  toRowIndex: number
): StepDraft[] {
  const step = steps.find(candidate => candidate.key === key);
  const rows = toStepListRows({ steps, groups });
  const remainingRows = rows.filter(row => row.key !== key);
  const rowsAbove = remainingRows.slice(0, toRowIndex);
  const stepIndex = rowsAbove.filter(row => row.type === 'step').length;
  const rowAbove = rowsAbove.at(-1);
  const groupKeyAbove = rowAbove?.type === 'step' ? rowAbove.step.groupKey : null;
  const groupKey = rowAbove?.type === 'group' ? rowAbove.key : groupKeyAbove;

  if (step === undefined) {
    return steps;
  }

  const remaining = steps.filter(candidate => candidate.key !== key);
  const dropped = [
    ...remaining.slice(0, stepIndex),
    { ...step, groupKey },
    ...remaining.slice(stepIndex),
  ];
  const liveGroups = toOrderedGroups(dropped, groups);
  const issues = findGroupingIssues(dropped, liveGroups);
  return issues.length === 0 ? dropped : steps;
}

export function nudgeGroupDraft(
  { steps, groups }: StepListDraft,
  key: string,
  direction: MoveDirection
): StepListDraft {
  const liveGroups = toOrderedGroups(steps, groups);
  const parentByKey = toParentByKey(liveGroups);
  const group = liveGroups.find(candidate => candidate.key === key);
  const range = toGroupRange(steps, parentByKey, key);
  const neighborIndex = direction === 'up' ? range.first - 1 : range.last + 1;
  const neighbor = steps[neighborIndex];

  if (group === undefined || neighbor === undefined) {
    return leaveParentGroup({ steps, groups: liveGroups }, key);
  }

  const neighborChain = toGroupChain(neighbor.groupKey, parentByKey);
  const isInSameParent = group.parentKey === null || neighborChain.includes(group.parentKey);

  if (!isInSameParent) {
    return leaveParentGroup({ steps, groups: liveGroups }, key);
  }

  const depth = toGroupChain(key, parentByKey).length - 1;
  const siblingKey = neighborChain[depth];
  const siblingRange =
    siblingKey === undefined
      ? { first: neighborIndex, last: neighborIndex }
      : toGroupRange(steps, parentByKey, siblingKey);
  const [upper, lower] = direction === 'up' ? [siblingRange, range] : [range, siblingRange];
  const reordered = [
    ...steps.slice(0, upper.first),
    ...steps.slice(lower.first, lower.last + 1),
    ...steps.slice(upper.first, upper.last + 1),
    ...steps.slice(lower.last + 1),
  ];
  return { steps: reordered, groups: liveGroups };
}

function toLiveParentByKey({ steps, groups }: StepListDraft) {
  const liveGroups = toOrderedGroups(steps, groups);
  return toParentByKey(liveGroups);
}

function replaceGroupKey(steps: StepDraft[], key: string, groupKey: string | null): StepDraft[] {
  return steps.map(step => (step.key === key ? { ...step, groupKey } : step));
}

function swapSteps(steps: StepDraft[], first: StepDraft, second: StepDraft): StepDraft[] {
  return steps.map(step => {
    if (step.key === first.key) {
      return second;
    }

    return step.key === second.key ? first : step;
  });
}

function leaveParentGroup({ steps, groups }: StepListDraft, key: string): StepListDraft {
  const group = groups.find(candidate => candidate.key === key);
  const parent = groups.find(candidate => candidate.key === group?.parentKey);

  if (parent === undefined) {
    return { steps, groups };
  }

  const movedGroups = groups.map(candidate =>
    candidate.key === key ? { ...candidate, parentKey: parent.parentKey } : candidate
  );
  return { steps, groups: movedGroups };
}

function toGroupRange(
  steps: StepDraft[],
  parentByKey: Map<string, string | null>,
  key: string
): StepRange {
  const indexes = steps.flatMap((step, index) => {
    const chain = toGroupChain(step.groupKey, parentByKey);
    return chain.includes(key) ? [index] : [];
  });
  return { first: indexes[0] ?? -1, last: indexes.at(-1) ?? -1 };
}
