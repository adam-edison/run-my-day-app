import { emptyTaskViewFilter, type TaskViewGroup } from '../task-view/task-view.domain';
import { toChangedCondition, toNewCondition } from './filter-conditions.helpers';
import type {
  TaskViewConditionChange,
  TaskViewFilterEdit,
  TaskViewFilterItem,
  TaskViewFilterPlace,
} from './task-view-builder.domain';

const maxGroupDepth = 3;

export function toEditedFilter(filter: TaskViewGroup, edit: TaskViewFilterEdit): TaskViewGroup {
  if (edit.type === 'conditionAdded') {
    const condition = toNewCondition('title');
    return addItem(filter, edit.groupPath, condition);
  }

  if (edit.type === 'groupAdded') {
    return addGroup(filter, edit.groupPath);
  }

  if (edit.type === 'itemRemoved') {
    return removeItem(filter, edit.place);
  }

  if (edit.type === 'matchChanged') {
    return updateGroup(filter, edit.groupPath, group => ({ ...group, match: edit.match }));
  }

  if (edit.type === 'conditionChanged') {
    return changeCondition(filter, edit.place, edit.change);
  }

  return emptyTaskViewFilter;
}

export function isGroupAllowedIn(groupPath: number[]): boolean {
  return groupPath.length + 2 <= maxGroupDepth;
}

export function toConditionCount(group: TaskViewGroup): number {
  const counts = group.conditions.map(item =>
    item.type === 'condition' ? 1 : toConditionCount(item)
  );
  return counts.reduce((total, count) => total + count, 0);
}

function addGroup(filter: TaskViewGroup, groupPath: number[]): TaskViewGroup {
  if (!isGroupAllowedIn(groupPath)) {
    return filter;
  }

  const condition = toNewCondition('title');
  const group: TaskViewGroup = { type: 'group', match: 'all', conditions: [condition] };
  return addItem(filter, groupPath, group);
}

function addItem(
  filter: TaskViewGroup,
  groupPath: number[],
  item: TaskViewFilterItem
): TaskViewGroup {
  return updateGroup(filter, groupPath, group => ({
    ...group,
    conditions: [...group.conditions, item],
  }));
}

function removeItem(
  filter: TaskViewGroup,
  { groupPath, index }: TaskViewFilterPlace
): TaskViewGroup {
  const shortened = updateGroup(filter, groupPath, group => ({
    ...group,
    conditions: group.conditions.filter((_item, itemIndex) => itemIndex !== index),
  }));
  return withoutEmptyGroups(shortened);
}

function withoutEmptyGroups(group: TaskViewGroup): TaskViewGroup {
  const items = group.conditions.map(item =>
    item.type === 'group' ? withoutEmptyGroups(item) : item
  );
  const conditions = items.filter(item => item.type === 'condition' || item.conditions.length > 0);
  return { ...group, conditions };
}

function changeCondition(
  filter: TaskViewGroup,
  { groupPath, index }: TaskViewFilterPlace,
  change: TaskViewConditionChange
): TaskViewGroup {
  return updateGroup(filter, groupPath, group => ({
    ...group,
    conditions: group.conditions.map((item, itemIndex) =>
      itemIndex === index && item.type === 'condition' ? toChangedCondition(item, change) : item
    ),
  }));
}

function updateGroup(
  group: TaskViewGroup,
  groupPath: number[],
  update: (group: TaskViewGroup) => TaskViewGroup
): TaskViewGroup {
  const [first, ...rest] = groupPath;

  if (first === undefined) {
    return update(group);
  }

  const conditions = group.conditions.map((item, index) =>
    index === first && item.type === 'group' ? updateGroup(item, rest, update) : item
  );
  return { ...group, conditions };
}
