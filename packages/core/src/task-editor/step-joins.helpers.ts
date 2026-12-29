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
    return added.map(item => toPlainItem(items, item));
  }

  return added.map(item =>
    item.type === 'group'
      ? withOuterGroup(items, item, group)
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

function toPlainItem(items: StepItem[], item: StepItem): StepItem {
  return item.type === 'step'
    ? { type: 'step', step: toPlainStep(item.step) }
    : withOuterGroup(items, item, undefined);
}

function withOuterGroup(
  items: StepItem[],
  moving: StepGroupItem,
  outerGroup: StepGroupItem | undefined
): StepItem {
  const { group } = moving;
  const parentGroupId = outerGroup?.group.key;

  if ((group.parentGroupId ?? undefined) === parentGroupId) {
    return moving;
  }

  const [outerBefore] = toItemPath(items, group.parentGroupId ?? null);
  const roundBefore = toOuterRound(outerBefore);
  const roundAfter = toOuterRound(outerGroup);
  const outerProgress = toOuterProgress(roundAfter);
  const everyRound = { finishedRounds: group.loopCount, finishedLoops: 0 };
  const moved = moving.items.map(item => {
    if (item.type === 'group' || item.step.status === 'done') {
      return item;
    }

    const { outerRound } = toNextLoop(item.step, group.loopCount);
    const ownProgress = outerRound > roundBefore ? everyRound : {};
    return { ...item, step: { ...item.step, ...ownProgress, ...outerProgress } };
  });
  return { ...moving, group: { ...group, parentGroupId }, items: moved };
}

function toOuterRound(outerGroup: StepItem | undefined): number {
  return outerGroup?.type === 'group' ? toGroupRound(outerGroup) : 0;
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
