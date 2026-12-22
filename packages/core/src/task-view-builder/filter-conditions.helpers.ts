import {
  toListOperators,
  toListValueKind,
  toNewListCondition,
} from '../list-query/filter-conditions.helpers';
import type { ListFieldSet, ListValueKind } from '../list-query/list-query.domain';
import { taskViewProperties } from '../task-view/task-view-properties.helpers';
import type {
  TaskViewCondition,
  TaskViewOperator,
  TaskViewProperty,
} from '../task-view/task-view.domain';

export const taskViewFieldSet: ListFieldSet<TaskViewProperty> = {
  fields: taskViewProperties,
  firstProperty: 'title',
};

export function toOperators(property: TaskViewProperty): TaskViewOperator[] {
  return toListOperators(taskViewFieldSet, property);
}

export function toOptions(property: TaskViewProperty): readonly string[] {
  return taskViewProperties[property].options;
}

export function toValueKind(property: TaskViewProperty, operator: TaskViewOperator): ListValueKind {
  return toListValueKind(taskViewFieldSet, property, operator);
}

export function toNewCondition(property: TaskViewProperty): TaskViewCondition {
  return toNewListCondition(taskViewFieldSet, property);
}
