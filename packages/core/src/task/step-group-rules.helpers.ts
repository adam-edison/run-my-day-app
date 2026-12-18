import type { StepGroupIdentity, StepWithGroup } from './step-group.domain';

export const repeatedStepGroupMessage = 'Each step group can appear once.';
export const unknownStepGroupMessage = 'A step can only be in a group that belongs to the task.';
export const emptyStepGroupMessage = 'A step group needs at least one step.';
export const separatedStepGroupMessage = 'Steps in the same group must be next to each other.';

export function hasUniqueStepGroupIds(groups: StepGroupIdentity[]): boolean {
  const ids = groups.map(group => group.id);
  return new Set(ids).size === groups.length;
}

export function hasKnownStepGroups(steps: StepWithGroup[], groups: StepGroupIdentity[]): boolean {
  const ids = groups.map(group => group.id);
  const groupIds = new Set(ids);
  return steps.every(step => isKnownGroup(step.groupId, groupIds));
}

export function hasUsedStepGroups(steps: StepWithGroup[], groups: StepGroupIdentity[]): boolean {
  const ids = steps.flatMap(step => toStepGroupIds(step.groupId));
  const usedIds = new Set(ids);
  return groups.every(group => usedIds.has(group.id));
}

export function hasContiguousStepGroups(steps: StepWithGroup[]): boolean {
  const seen = new Set<string>();
  let current: string | null = null;
  for (const step of steps) {
    const groupId = step.groupId ?? null;
    if (groupId === current) {
      continue;
    }
    if (groupId !== null && seen.has(groupId)) {
      return false;
    }
    if (current !== null) {
      seen.add(current);
    }
    current = groupId;
  }
  return true;
}

function isKnownGroup(groupId: string | null | undefined, groupIds: Set<string>): boolean {
  return groupId == null || groupIds.has(groupId);
}

function toStepGroupIds(groupId: string | null | undefined): string[] {
  if (groupId == null) {
    return [];
  }
  return [groupId];
}
