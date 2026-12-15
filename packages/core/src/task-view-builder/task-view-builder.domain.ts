import type {
  TaskViewCondition,
  TaskViewGroup,
  TaskViewGroupMatch,
  TaskViewOperand,
  TaskViewOperator,
  TaskViewProperty,
  TaskViewSort,
} from '../task-view/task-view.domain';

export type TaskViewFilterItem = TaskViewCondition | TaskViewGroup;

export interface TaskViewFilterPlace {
  groupIndex: number | null;
  index: number;
}

export type TaskViewConditionChange =
  | { type: 'property'; property: TaskViewProperty }
  | { type: 'operator'; operator: TaskViewOperator }
  | { type: 'value'; value: TaskViewOperand };

export type TaskViewFilterEdit =
  | { type: 'conditionAdded'; groupIndex: number | null }
  | { type: 'groupAdded' }
  | { type: 'itemRemoved'; place: TaskViewFilterPlace }
  | { type: 'matchChanged'; groupIndex: number | null; match: TaskViewGroupMatch }
  | { type: 'conditionChanged'; place: TaskViewFilterPlace; change: TaskViewConditionChange }
  | { type: 'cleared' };

export type TaskViewSortEdit =
  | { type: 'sortAdded'; property: TaskViewSort['property'] }
  | { type: 'sortChanged'; index: number; sort: TaskViewSort }
  | { type: 'sortRemoved'; index: number };
