import type { StepGroupIdentity, StepGrouping } from './step-group.domain';
import { toGroupPath } from './step-tree.helpers';

export const repeatedStepGroupMessage = 'Each step group can appear once.';
export const unknownStepGroupMessage = 'A step can only be in a group that belongs to the task.';
export const unknownOuterGroupMessage = 'A group can only be in a group that belongs to the task.';
export const groupNestedTooDeepMessage = 'A group inside a group cannot hold another group.';
export const separatedStepGroupMessage = 'Steps in the same group must be next to each other.';

export function hasUniqueStepGroupIds(groups: StepGroupIdentity[]): boolean {
  const ids = groups.map(group => group.id);
  return new Set(ids).size === groups.length;
}

export function hasKnownStepGroups({ steps, groups }: StepGrouping): boolean {
  const ids = groups.map(group => group.id);
  const groupIds = new Set(ids);
  return steps.every(step => isKnownGroup(step.groupId, groupIds));
}

export function hasKnownOuterGroups({ groups }: Pick<StepGrouping, 'groups'>): boolean {
  const ids = groups.map(group => group.id);
  const groupIds = new Set(ids);
  return groups.every(group => isKnownGroup(group.parentGroupId, groupIds));
}

export function hasTwoGroupLevels({ groups }: Pick<StepGrouping, 'groups'>): boolean {
  const nested = groups.filter(group => group.parentGroupId != null);
  const nestedIds = nested.map(group => group.id);
  return nested.every(group => !nestedIds.includes(group.parentGroupId ?? ''));
}

export function hasContiguousStepGroups({ steps, groups }: StepGrouping): boolean {
  const lastIndexes = new Map<string, number>();

  return steps.every((step, index) => {
    const path = toGroupPath(step.groupId, groups).map(group => group.id);
    const isNextToGroup = path.every(id => (lastIndexes.get(id) ?? index - 1) === index - 1);
    path.forEach(id => lastIndexes.set(id, index));
    return isNextToGroup;
  });
}

function isKnownGroup(groupId: string | null | undefined, groupIds: Set<string>): boolean {
  return groupId == null || groupIds.has(groupId);
}
