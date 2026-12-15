import { taskViewProperties } from '../task-view/task-view-properties.helpers';
import {
  emptyTaskViewFilter,
  type TaskViewCondition,
  type TaskViewGroup,
  type TaskViewOperand,
  type TaskViewOperator,
  type TaskViewProperty,
  type TaskViewValueKind,
} from '../task-view/task-view.domain';
import type {
  TaskViewConditionChange,
  TaskViewFilterEdit,
  TaskViewFilterItem,
  TaskViewFilterPlace,
} from './task-view-builder.domain';

const firstProperty: TaskViewProperty = 'title';

export function toEditedFilter(filter: TaskViewGroup, edit: TaskViewFilterEdit): TaskViewGroup {
  if (edit.type === 'conditionAdded') {
    return addCondition(filter, edit.groupIndex);
  }

  if (edit.type === 'groupAdded') {
    return addGroup(filter);
  }

  if (edit.type === 'itemRemoved') {
    return removeItem(filter, edit.place);
  }

  if (edit.type === 'matchChanged') {
    return updateGroup(filter, edit.groupIndex, group => ({ ...group, match: edit.match }));
  }

  if (edit.type === 'conditionChanged') {
    return changeCondition(filter, edit.place, edit.change);
  }

  return emptyTaskViewFilter;
}

export function toConditionCount(group: TaskViewGroup): number {
  const counts = group.conditions.map(item =>
    item.type === 'condition' ? 1 : toConditionCount(item)
  );
  return counts.reduce((total, count) => total + count, 0);
}

export function toOperators(property: TaskViewProperty): TaskViewOperator[] {
  const { operators } = taskViewProperties[property];
  return operators.map(choice => choice.operator);
}

export function toValueKind(property: TaskViewProperty, operator: TaskViewOperator) {
  const { operators } = taskViewProperties[property];
  const choice = operators.find(option => option.operator === operator);
  return choice?.valueKind ?? 'none';
}

export function toNewCondition(property: TaskViewProperty): TaskViewCondition {
  const [firstChoice] = taskViewProperties[property].operators;
  const operator = firstChoice?.operator ?? 'isEmpty';
  return toFirstCondition(property, operator);
}

function addCondition(filter: TaskViewGroup, groupIndex: number | null): TaskViewGroup {
  const condition = toNewCondition(firstProperty);
  return updateGroup(filter, groupIndex, group => ({
    ...group,
    conditions: [...group.conditions, condition],
  }));
}

function addGroup(filter: TaskViewGroup): TaskViewGroup {
  const condition = toNewCondition(firstProperty);
  const group: TaskViewGroup = { type: 'group', match: 'all', conditions: [condition] };
  return { ...filter, conditions: [...filter.conditions, group] };
}

function removeItem(
  filter: TaskViewGroup,
  { groupIndex, index }: TaskViewFilterPlace
): TaskViewGroup {
  const shortened = updateGroup(filter, groupIndex, group => ({
    ...group,
    conditions: group.conditions.filter((_item, itemIndex) => itemIndex !== index),
  }));
  const conditions = shortened.conditions.filter(
    item => item.type === 'condition' || item.conditions.length > 0
  );
  return { ...shortened, conditions };
}

function changeCondition(
  filter: TaskViewGroup,
  { groupIndex, index }: TaskViewFilterPlace,
  change: TaskViewConditionChange
): TaskViewGroup {
  return updateGroup(filter, groupIndex, group => ({
    ...group,
    conditions: group.conditions.map((item, itemIndex) =>
      itemIndex === index && item.type === 'condition' ? toChangedCondition(item, change) : item
    ),
  }));
}

function toChangedCondition(
  condition: TaskViewCondition,
  change: TaskViewConditionChange
): TaskViewCondition {
  if (change.type === 'property') {
    return toNewCondition(change.property);
  }

  if (change.type === 'value') {
    return { ...condition, value: change.value };
  }

  const { property, operator } = condition;
  const operators = toOperators(property);

  if (!operators.includes(change.operator)) {
    return condition;
  }

  const kind = toValueKind(property, operator);
  const nextKind = toValueKind(property, change.operator);
  return kind === nextKind
    ? { ...condition, operator: change.operator }
    : toFirstCondition(property, change.operator);
}

function toFirstCondition(
  property: TaskViewProperty,
  operator: TaskViewOperator
): TaskViewCondition {
  const condition: TaskViewCondition = { type: 'condition', property, operator };
  const valueKind = toValueKind(property, operator);

  if (valueKind === 'none' || valueKind === 'option') {
    return condition;
  }

  const firstValues: Record<Exclude<TaskViewValueKind, 'none' | 'option'>, TaskViewOperand> = {
    text: '',
    number: 0,
    date: { daysFromToday: 0 },
    options: [],
    boolean: true,
    ids: [],
  };
  return { ...condition, value: firstValues[valueKind] };
}

function updateGroup(
  filter: TaskViewGroup,
  groupIndex: number | null,
  update: (group: TaskViewGroup) => TaskViewGroup
): TaskViewGroup {
  if (groupIndex === null) {
    return update(filter);
  }

  const conditions = filter.conditions.map((item: TaskViewFilterItem, index) =>
    index === groupIndex && item.type === 'group' ? update(item) : item
  );
  return { ...filter, conditions };
}
