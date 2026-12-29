import { toNextLoop, toNextLoopOfGroup, toOuterProgress } from '../task/step-loops.helpers';
import type { StepDraft, StepGroupItem, StepItem } from './step-draft.domain';
import { toItemPath, toItemSteps, toPlainStep } from './step-items.helpers';

export function toJoinedItems(
  items: StepItem[],
  added: StepItem[],
  groupKey: string | null
): StepItem[] {
  const path = toItemPath(items, groupKey).filter(item => item.type === 'group');
  const [group, outerGroup] = path.reverse();

  if (group === undefined) {
    return added.map(toPlainItem);
  }

  return added.map(item =>
    item.type === 'group'
      ? toNestedGroup(item, group)
      : { type: 'step', step: toJoinedStep(item.step, group, outerGroup) }
  );
}

export function toWrappedItem(item: StepItem, groupKey: string): StepItem {
  if (item.type === 'group') {
    return { ...item, group: { ...item.group, parentGroupId: groupKey } };
  }

  const { step } = item;
  const isInOuterGroup = step.groupId !== null && step.status !== 'done';
  const outerProgress = toOuterProgress(step.finishedRounds);
  const rounds = isInOuterGroup ? { ...outerProgress, finishedRounds: 0 } : {};
  return { type: 'step', step: { ...step, ...rounds, groupId: groupKey } };
}

function toPlainItem(item: StepItem): StepItem {
  if (item.type === 'step') {
    return { type: 'step', step: toPlainStep(item.step) };
  }

  return item.group.parentGroupId == null ? item : withOuterGroup(item, undefined, 0);
}

function toNestedGroup(item: StepGroupItem, outerGroup: StepGroupItem): StepItem {
  const { key } = outerGroup.group;
  const outerRound = toGroupRound(outerGroup);
  return item.group.parentGroupId === key ? item : withOuterGroup(item, key, outerRound);
}

function withOuterGroup(
  { type, group, items }: StepGroupItem,
  parentGroupId: string | undefined,
  outerRound: number
): StepItem {
  const outerProgress = toOuterProgress(outerRound);
  const moved = items.map(item =>
    item.type === 'step' && item.step.status !== 'done'
      ? { ...item, step: { ...item.step, ...outerProgress } }
      : item
  );
  return { type, group: { ...group, parentGroupId }, items: moved };
}

function toJoinedStep(
  step: StepDraft,
  group: StepGroupItem,
  outerGroup: StepGroupItem | undefined
): StepDraft {
  const groupId = group.group.key;

  if (step.groupId === groupId || step.status === 'done') {
    return { ...step, groupId };
  }

  const rounds =
    outerGroup === undefined
      ? { finishedRounds: toGroupRound(group) }
      : toInnerRounds(group, outerGroup);
  return { ...toPlainStep(step), groupId, ...rounds };
}

function toGroupRound({ group, items }: StepGroupItem): number {
  const rounds = items.flatMap(item =>
    toItemSteps(item)
      .filter(step => step.status !== 'done')
      .map(step =>
        item.type === 'group'
          ? toNextLoop(step, item.group.loopCount).outerRound
          : toNextLoopOfGroup(step).round
      )
  );
  const hasSteps = items.some(item => toItemSteps(item).length > 0);
  return hasSteps ? Math.min(...rounds, group.loopCount - 1) : 0;
}

function toInnerRounds(inner: StepGroupItem, outer: StepGroupItem) {
  const { loopCount } = inner.group;
  const steps = toItemSteps(inner);
  const openSteps = steps.filter(step => step.status !== 'done');
  const outerRound = toGroupRound(outer);
  const lastRound = {
    ...toOuterProgress(outerRound),
    finishedRounds: loopCount - 1,
  };

  if (steps.length === 0) {
    return { ...lastRound, finishedRounds: 0 };
  }

  const [first] = openSteps
    .map(step => toNextLoop(step, loopCount))
    .sort((one, other) => one.outerRound - other.outerRound || one.round - other.round);
  return first === undefined || first.outerRound >= outer.group.loopCount
    ? lastRound
    : { ...toOuterProgress(first.outerRound), finishedRounds: first.round };
}
