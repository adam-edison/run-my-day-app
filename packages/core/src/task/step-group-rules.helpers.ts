import type { PlacedGroup, StepGroupIdentity, StepWithGroup } from './step-group.domain';

export const repeatedStepGroupMessage = 'Each step group can appear once.';
export const unknownStepGroupMessage = 'A step can only be in a group that belongs to the task.';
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

export function toPlacedGroups<Group extends PlacedGroup>(
  groups: Group[],
  steps: StepWithGroup[]
): Group[] {
  const placed = groups.map(group => ({ ...group, position: toGroupPosition(group, steps) }));
  return placed.sort((first, second) => first.position - second.position);
}

function toGroupPosition(group: PlacedGroup, steps: StepWithGroup[]): number {
  const firstIndex = steps.findIndex(step => step.groupId === group.id);

  if (firstIndex !== -1) {
    return firstIndex;
  }

  const nextIndex = steps.findIndex((step, index) => {
    const groupBefore = steps[index - 1]?.groupId ?? null;
    return index >= group.position && (groupBefore === null || groupBefore !== step.groupId);
  });
  return nextIndex === -1 ? steps.length : nextIndex;
}

function isKnownGroup(groupId: string | null | undefined, groupIds: Set<string>): boolean {
  return groupId == null || groupIds.has(groupId);
}
