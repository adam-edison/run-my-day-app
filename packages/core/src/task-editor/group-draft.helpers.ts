import {
  toGroupChain,
  toItemsEstimateSeconds,
  toOrderedGroups,
  toParentByKey,
  toSharedChain,
  toTaskItems,
} from '../task/grouping.helpers';
import {
  defaultStepLoopCount,
  type StepGroup,
  type StepGroupRequest,
  type Task,
  type TaskItem,
} from '../task/task.domain';
import { toStepDrafts } from './step-draft.helpers';
import type {
  GroupDraft,
  StepDraft,
  StepGrouping,
  StepListDraft,
  PlacedRow,
  StepListRow,
} from './task-editor.domain';

export function toStepListDraft({ steps, groups }: Pick<Task, 'steps' | 'groups'>): StepListDraft {
  const stepDrafts = toStepDrafts(steps);
  const groupDrafts = toGroupDrafts(groups);
  return { steps: stepDrafts, groups: groupDrafts };
}

export function groupStepDrafts(
  { steps, groups }: StepListDraft,
  selectedKeys: string[],
  key: string
): StepGrouping {
  const liveGroups = toOrderedGroups(steps, groups);
  const parentByKey = toParentByKey(liveGroups);
  const selectedSteps = steps.filter(step => selectedKeys.includes(step.key));
  const selectedChains = selectedSteps.map(step => toGroupChain(step.groupKey, parentByKey));
  const [firstChain = [], ...otherChains] = selectedChains;
  const parentChain = otherChains.reduce(toSharedChain, firstChain);
  const topGroupKeys = selectedChains.flatMap(chain => chain[parentChain.length] ?? []);
  const isGroupable =
    selectedSteps.length > 0 &&
    isEachSelectedNextToTheOther(steps, selectedKeys) &&
    isEachTopGroupSelected({ steps, groups: liveGroups }, selectedKeys, topGroupKeys);

  if (!isGroupable) {
    return { type: 'refused' };
  }

  const parentKey = parentChain.at(-1) ?? null;
  const title = `Group ${liveGroups.length + 1}`;
  const group = { key, title, loopCount: defaultStepLoopCount, parentKey };
  const groupedSteps = steps.map(step =>
    selectedKeys.includes(step.key) && step.groupKey === parentKey
      ? { ...step, groupKey: key }
      : step
  );
  const nestedGroups = liveGroups.map(liveGroup =>
    topGroupKeys.includes(liveGroup.key) ? { ...liveGroup, parentKey: key } : liveGroup
  );
  return { type: 'grouped', steps: groupedSteps, groups: [...nestedGroups, group] };
}

export function renameGroupDraft(groups: GroupDraft[], key: string, title: string): GroupDraft[] {
  const singleLineTitle = title.replace(/\s*[\r\n]+\s*/g, ' ');
  return groups.map(group => (group.key === key ? { ...group, title: singleLineTitle } : group));
}

export function changeGroupLoopCountDraft(
  groups: GroupDraft[],
  key: string,
  loopCount: number
): GroupDraft[] {
  return groups.map(group => (group.key === key ? { ...group, loopCount } : group));
}

export function ungroupDraft({ steps, groups }: StepListDraft, key: string): StepListDraft {
  const group = groups.find(candidate => candidate.key === key);

  if (group === undefined) {
    return { steps, groups };
  }

  const { parentKey } = group;
  const ungroupedSteps = steps.map(step =>
    step.groupKey === key ? { ...step, groupKey: parentKey } : step
  );
  const remainingGroups = groups.filter(candidate => candidate.key !== key);
  const movedGroups = remainingGroups.map(candidate =>
    candidate.parentKey === key ? { ...candidate, parentKey } : candidate
  );
  return { steps: ungroupedSteps, groups: movedGroups };
}

export function toGroupRequests({ steps, groups }: StepListDraft): StepGroupRequest[] {
  const liveGroups = toOrderedGroups(steps, groups);
  return liveGroups.map(({ id, key, title, loopCount, parentKey }) =>
    id === undefined
      ? { key, title, loopCount, parentKey }
      : { id, key, title, loopCount, parentKey }
  );
}

export function toStepListRows({ steps, groups }: StepListDraft): StepListRow[] {
  const items = toTaskItems(steps, groups);
  const indexEntries = steps.map((step, index) => [step.key, index] as const);
  const stepIndexes = new Map(indexEntries);
  const rows = toRows(items, 0, stepIndexes);
  const lastIndex = steps.length - 1;
  return rows.map(row => ({
    ...row,
    canMoveUp: row.depth > 0 || row.range.first > 0,
    canMoveDown: row.depth > 0 || row.range.last < lastIndex,
  }));
}

export function toStepListEstimateSeconds({ steps, groups }: StepListDraft): number {
  const items = toTaskItems(steps, groups);
  return toItemsEstimateSeconds(items);
}

function isEachSelectedNextToTheOther(steps: StepDraft[], selectedKeys: string[]): boolean {
  const selectedIndexes = steps.flatMap((step, index) =>
    selectedKeys.includes(step.key) ? [index] : []
  );
  const firstIndex = selectedIndexes[0] ?? 0;
  const lastIndex = selectedIndexes.at(-1) ?? 0;
  return lastIndex - firstIndex === selectedIndexes.length - 1;
}

function isEachTopGroupSelected(
  { steps, groups }: StepListDraft,
  selectedKeys: string[],
  topGroupKeys: string[]
): boolean {
  const parentByKey = toParentByKey(groups);
  const unselectedSteps = steps.filter(step => !selectedKeys.includes(step.key));
  const unselectedChains = unselectedSteps.map(step => toGroupChain(step.groupKey, parentByKey));
  return unselectedChains.every(chain => !chain.some(groupKey => topGroupKeys.includes(groupKey)));
}

function toRows(
  items: TaskItem<StepDraft, GroupDraft>[],
  depth: number,
  stepIndexes: Map<string, number>
): PlacedRow[] {
  return items.flatMap(item => {
    if (item.type === 'step') {
      const index = stepIndexes.get(item.step.key) ?? 0;
      const range = { first: index, last: index };
      return [{ type: 'step' as const, key: item.step.key, step: item.step, depth, index, range }];
    }

    const loopSeconds = toItemsEstimateSeconds(item.items);
    const estimateSeconds = loopSeconds * item.group.loopCount;
    const childRows = toRows(item.items, depth + 1, stepIndexes);
    const first = childRows[0]?.range.first ?? 0;
    const last = childRows.at(-1)?.range.last ?? 0;
    const groupRow = {
      type: 'group' as const,
      key: item.group.key,
      group: item.group,
      depth,
      estimateSeconds,
      range: { first, last },
    };
    return [groupRow, ...childRows];
  });
}

function toGroupDrafts(groups: StepGroup[]): GroupDraft[] {
  return groups.map(({ id, title, loopCount, parentGroupId }) => ({
    key: id,
    id,
    title,
    loopCount,
    parentKey: parentGroupId,
  }));
}
