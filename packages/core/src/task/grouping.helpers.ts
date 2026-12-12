import type { z } from 'zod';

import type {
  GroupedStep,
  GroupingIssue,
  GroupingRequest,
  GroupLink,
  GroupMember,
  GroupNode,
  TaskItem,
} from './task.domain';

export const groupingMessages: Record<GroupingIssue, string> = {
  duplicateGroup: 'Give each group its own key.',
  unknownGroup: 'Send each group that a step or a group names.',
  groupCycle: 'A group cannot contain itself.',
  emptyGroup: 'Put at least one step in each group.',
  splitGroup: "Keep each group's steps next to each other.",
};

export function checkGrouping({ steps, groups }: GroupingRequest, context: z.RefinementCtx): void {
  const members = steps.map(step => ({ groupKey: step.groupKey ?? null }));
  const issues = findGroupingIssues(members, groups ?? []);

  for (const issue of issues) {
    context.addIssue({ code: 'custom', path: ['groups'], message: groupingMessages[issue] });
  }
}

export function findGroupingIssues(steps: GroupMember[], groups: GroupLink[]): GroupingIssue[] {
  const parentByKey = toParentByKey(groups);

  if (parentByKey.size !== groups.length) {
    return ['duplicateGroup'];
  }

  const keys = [...groups.map(group => group.parentKey), ...steps.map(step => step.groupKey)];
  const hasUnknownKey = keys.some(key => key !== null && !parentByKey.has(key));

  if (hasUnknownKey) {
    return ['unknownGroup'];
  }

  const hasCycle = groups.some(group => isInCycle(group.key, parentByKey));
  return hasCycle ? ['groupCycle'] : findLayoutIssues(steps, groups, parentByKey);
}

export function toTaskItems<S extends GroupedStep, G extends GroupNode>(
  steps: S[],
  groups: G[]
): TaskItem<S, G>[] {
  const parentByKey = toParentByKey(groups);
  const groupEntries = groups.map(group => [group.key, group] as const);
  const groupByKey = new Map(groupEntries);
  const items: TaskItem<S, G>[] = [];
  let open: { key: string; items: TaskItem<S, G>[] }[] = [];

  for (const step of steps) {
    const chain = toGroupChain(step.groupKey, parentByKey);
    const openKeys = open.map(entry => entry.key);
    const kept = toSharedChain(openKeys, chain).length;
    const opened = chain.slice(kept).flatMap(key => groupByKey.get(key) ?? []);
    open = open.slice(0, kept);

    for (const group of opened) {
      const groupItem = { type: 'group' as const, group, items: [] };
      (open.at(-1)?.items ?? items).push(groupItem);
      open.push({ key: group.key, items: groupItem.items });
    }

    (open.at(-1)?.items ?? items).push({ type: 'step', step });
  }

  return items;
}

export function toItemsEstimateSeconds(items: TaskItem<GroupedStep, GroupNode>[]): number {
  return items.reduce((total, item) => total + toItemEstimateSeconds(item), 0);
}

export function toStepRunOrder<S extends GroupedStep>(items: TaskItem<S, GroupNode>[]): S[] {
  return items.flatMap(item => {
    if (item.type === 'step') {
      return Array.from({ length: item.step.loopCount }, () => item.step);
    }

    const loop = toStepRunOrder(item.items);
    const loops = Array.from({ length: item.group.loopCount }, () => loop);
    return loops.flat();
  });
}

export function toOrderedGroups<G extends GroupLink>(steps: GroupMember[], groups: G[]): G[] {
  const parentByKey = toParentByKey(groups);
  const groupEntries = groups.map(group => [group.key, group] as const);
  const groupByKey = new Map(groupEntries);
  const chains = steps.flatMap(step => toGroupChain(step.groupKey, parentByKey));
  const orderedKeys = new Set(chains);
  return [...orderedKeys].flatMap(key => groupByKey.get(key) ?? []);
}

export function toGroupChain(
  key: string | null,
  parentByKey: Map<string, string | null>
): string[] {
  const chain: string[] = [];
  let current = key;

  while (current !== null && parentByKey.has(current) && !chain.includes(current)) {
    chain.unshift(current);
    current = parentByKey.get(current) ?? null;
  }

  return chain;
}

export function toParentByKey(groups: GroupLink[]) {
  const parentEntries = groups.map(group => [group.key, group.parentKey] as const);
  return new Map(parentEntries);
}

export function toSharedChain(first: string[], second: string[]): string[] {
  const index = first.findIndex((key, position) => key !== second[position]);
  return index === -1 ? first.slice(0, second.length) : first.slice(0, index);
}

function toItemEstimateSeconds(item: TaskItem<GroupedStep, GroupNode>): number {
  if (item.type === 'step') {
    return item.step.estimateSeconds * item.step.loopCount;
  }

  const loopSeconds = toItemsEstimateSeconds(item.items);
  return loopSeconds * item.group.loopCount;
}

function isInCycle(key: string, parentByKey: Map<string, string | null>): boolean {
  const visited = new Set<string>();
  let current = parentByKey.get(key) ?? null;

  while (current !== null && !visited.has(current)) {
    if (current === key) {
      return true;
    }

    visited.add(current);
    current = parentByKey.get(current) ?? null;
  }

  return false;
}

function findLayoutIssues(
  steps: GroupMember[],
  groups: GroupLink[],
  parentByKey: Map<string, string | null>
): GroupingIssue[] {
  const endedKeys = new Set<string>();
  const usedKeys = new Set<string>();
  let open: string[] = [];

  for (const step of steps) {
    const chain = toGroupChain(step.groupKey, parentByKey);
    const kept = toSharedChain(open, chain).length;
    open.slice(kept).forEach(key => endedKeys.add(key));
    const isReopened = chain.slice(kept).some(key => endedKeys.has(key));

    if (isReopened) {
      return ['splitGroup'];
    }

    chain.forEach(key => usedKeys.add(key));
    open = chain;
  }

  const hasEmptyGroup = groups.some(group => !usedKeys.has(group.key));
  return hasEmptyGroup ? ['emptyGroup'] : [];
}
