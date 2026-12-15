import { taskStatusLabels } from '@run-my-day/core/task';
import type {
  TaskViewGroupMatch,
  TaskViewOperator,
  TaskViewProperty,
} from '@run-my-day/core/task-view';
import { toOptions } from '@run-my-day/core/task-view-builder';

import { PRIORITY_MENU_LABELS } from '../task/task.messages';

import type { FilterChoice } from './task-view.domain';

export const FILTER_PROPERTY_LABELS: Record<TaskViewProperty, string> = {
  title: 'Title',
  status: 'Status',
  priority: 'Priority',
  due: 'Due',
  repeat: 'Repeats',
  estimate: 'Estimate',
  steps: 'Steps',
  createdAt: 'Created',
  id: 'Task',
  routine: 'In a routine',
};

export const FILTER_OPERATOR_LABELS: Record<TaskViewOperator, string> = {
  contains: 'contains',
  doesNotContain: 'does not contain',
  is: 'is',
  isNot: 'is not',
  startsWith: 'starts with',
  endsWith: 'ends with',
  isAnyOf: 'is any of',
  isNoneOf: 'is none of',
  isEmpty: 'is empty',
  isNotEmpty: 'is not empty',
  isBefore: 'is before',
  isAfter: 'is after',
  isOnOrBefore: 'is on or before',
  isOnOrAfter: 'is on or after',
  greaterThan: 'more than',
  lessThan: 'less than',
  greaterThanOrEqualTo: 'at least',
  lessThanOrEqualTo: 'at most',
};

export const FILTER_MATCH_CHOICES: readonly FilterChoice<TaskViewGroupMatch>[] = [
  { value: 'all', label: 'And' },
  { value: 'any', label: 'Or' },
];

export const FILTER_YES_NO_CHOICES: readonly FilterChoice<'true' | 'false'>[] = [
  { value: 'true', label: 'Yes' },
  { value: 'false', label: 'No' },
];

export const FILTER_DATE_CHOICES: readonly FilterChoice<string>[] = [
  { value: '0', label: 'Today' },
  { value: '1', label: 'Tomorrow' },
  { value: '-1', label: 'Yesterday' },
  { value: '7', label: 'One week from today' },
  { value: '-7', label: 'One week ago' },
  { value: 'exact', label: 'Exact date' },
];

export const FILTER_PROPERTY_ORDER: readonly TaskViewProperty[] = [
  'title',
  'status',
  'priority',
  'due',
  'repeat',
  'estimate',
  'steps',
  'createdAt',
  'routine',
  'id',
];

const optionLabels: Record<string, string> = { ...taskStatusLabels, ...PRIORITY_MENU_LABELS };

export function toOptionChoices(property: TaskViewProperty): FilterChoice<string>[] {
  const options = toOptions(property);
  return options.map(option => ({ value: option, label: optionLabels[option] ?? option }));
}

export function toFilterCountLabel(count: number): string {
  return count === 1 ? 'Filter, 1 filter' : `Filter, ${count} filters`;
}

export function toMatchCountText(matchCount: number, taskCount: number): string {
  return taskCount === 1
    ? `${matchCount} of 1 task matches`
    : `${matchCount} of ${taskCount} tasks match`;
}
