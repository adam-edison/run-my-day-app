import type {
  GroupedStep,
  NestedGroup,
  PlacedGroup,
  StepTreeEntry,
  StepTreeItem,
  StepWithGroup,
} from './step-group.domain';

export function toStepTree<Group extends PlacedGroup, Step extends StepWithGroup>(
  groups: Group[],
  steps: Step[]
): StepTreeItem<Group, Step>[] {
  const groupEntries = groups.map(group => ({
    index: toFirstIndex(group, groups, steps),
    entry: { type: 'group' as const, group },
  }));
  const stepEntries = steps.map((step, index) => ({
    index,
    entry: { type: 'step' as const, step },
  }));
  const placed = [...groupEntries, ...stepEntries];
  const ordered = placed.sort((first, second) => first.index - second.index);
  const entries = ordered.map(({ entry }) => entry);
  return toNestedItems(entries);
}

export function toNestedItems<Group extends NestedGroup, Step extends StepWithGroup>(
  entries: StepTreeEntry<Group, Step>[]
): StepTreeItem<Group, Step>[] {
  const groups = entries.flatMap(entry => (entry.type === 'group' ? [entry.group] : []));
  const entriesByGroup = new Map<string, StepTreeEntry<Group, Step>[]>();

  for (const entry of entries) {
    const outerGroups =
      entry.type === 'group'
        ? toGroupPath(entry.group.id, groups).slice(0, -1)
        : toGroupPath(entry.step.groupId, groups);
    const groupId = outerGroups.at(-1)?.id ?? topLevel;
    const siblings = entriesByGroup.get(groupId) ?? [];
    siblings.push(entry);
    entriesByGroup.set(groupId, siblings);
  }

  return toItemsOf(topLevel, entriesByGroup);
}

export function toFlatSteps<Group extends { position: number }, Step>(
  items: StepTreeItem<Group, Step>[]
): { groups: Group[]; steps: Step[] } {
  return { groups: toFlatGroups(items, 0), steps: items.flatMap(toStepsOf) };
}

export function toPlacedGroups<Group extends PlacedGroup>(
  groups: Group[],
  steps: StepWithGroup[]
): Group[] {
  const tree = toStepTree(groups, steps);
  return toFlatSteps(tree).groups;
}

export function toGroupPath<Group extends NestedGroup>(
  groupId: string | null | undefined,
  groups: Group[]
): Group[] {
  const [group] = groups.filter(({ id }) => id === groupId);

  if (group === undefined) {
    return [];
  }

  const outerGroups = groups.filter(({ id }) => id === group.parentGroupId);
  const isTooDeep = outerGroups.some(outer => groups.some(({ id }) => id === outer.parentGroupId));
  return isTooDeep ? [group] : [...outerGroups, group];
}

export function hasSameOuterGroup(before: GroupedStep, after: GroupedStep): boolean {
  const [outerBefore] = toGroupPath(before.groupId, before.groups).slice(0, -1);
  const [outerAfter] = toGroupPath(after.groupId, after.groups).slice(0, -1);
  return outerBefore?.id === outerAfter?.id;
}

const topLevel = '';

function toFlatGroups<Group extends { position: number }, Step>(
  items: StepTreeItem<Group, Step>[],
  start: number
): Group[] {
  let position = start;
  return items.flatMap(item => {
    const first = position;
    position += toStepsOf(item).length;
    return item.type === 'step'
      ? []
      : [{ ...item.group, position: first }, ...toFlatGroups(item.items, first)];
  });
}

function toStepsOf<Group, Step>(item: StepTreeItem<Group, Step>): Step[] {
  return item.type === 'step' ? [item.step] : item.items.flatMap(toStepsOf);
}

function toItemsOf<Group extends NestedGroup, Step>(
  groupId: string,
  entriesByGroup: Map<string, StepTreeEntry<Group, Step>[]>
): StepTreeItem<Group, Step>[] {
  const entries = entriesByGroup.get(groupId) ?? [];
  return entries.map(entry =>
    entry.type === 'step' ? entry : { ...entry, items: toItemsOf(entry.group.id, entriesByGroup) }
  );
}

function toFirstIndex(group: PlacedGroup, groups: PlacedGroup[], steps: StepWithGroup[]): number {
  const innerGroups = groups.filter(inner => inner.parentGroupId === group.id);
  const groupIds = [group, ...innerGroups].map(({ id }) => id);
  const index = steps.findIndex(step => groupIds.includes(step.groupId ?? topLevel));
  return index === -1 ? group.position : index;
}
