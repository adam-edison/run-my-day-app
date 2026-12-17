import { taskStatusLabels } from '@run-my-day/core/task';
import type {
  TaskViewGroupMatch,
  TaskViewOperator,
  TaskViewProperty,
  TaskViewSort,
} from '@run-my-day/core/task-view';
import { toOptions } from '@run-my-day/core/task-view-builder';
import type { TaskViewSaveStatus } from '@run-my-day/core/task-view-picker';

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

const FILTER_OPERATOR_LABELS: Record<TaskViewOperator, string> = {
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
  { value: '7', label: 'In 1 week', spokenLabel: 'One week from today' },
  { value: '-7', label: '1 week ago', spokenLabel: 'One week ago' },
  { value: 'exact', label: 'Exact date' },
];

const DATE_OPERATOR_LABELS: Partial<Record<TaskViewOperator, string>> = {
  is: 'on',
  isBefore: 'before',
  isAfter: 'after',
  isOnOrBefore: 'by',
  isOnOrAfter: 'since',
};

const DATE_SPOKEN_OPERATOR_LABELS: Partial<Record<TaskViewOperator, string>> = {
  is: 'is on',
};

export function toOperatorChoice(
  operator: TaskViewOperator,
  isDateValue: boolean
): FilterChoice<TaskViewOperator> {
  const spokenLabel = FILTER_OPERATOR_LABELS[operator];
  const dateLabel = isDateValue ? DATE_OPERATOR_LABELS[operator] : undefined;
  return dateLabel === undefined
    ? { value: operator, label: spokenLabel }
    : {
        value: operator,
        label: dateLabel,
        spokenLabel: DATE_SPOKEN_OPERATOR_LABELS[operator] ?? spokenLabel,
      };
}

export const SORT_DIRECTION_CHOICES: readonly FilterChoice<TaskViewSort['direction']>[] = [
  { value: 'ascending', label: 'Ascending' },
  { value: 'descending', label: 'Descending' },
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

export const SORT_PROPERTY_ORDER: readonly TaskViewSort['property'][] =
  FILTER_PROPERTY_ORDER.filter(
    (property): property is TaskViewSort['property'] => property !== 'id'
  );

export const VIEW_SAVE_STATUS_TEXTS: Record<TaskViewSaveStatus, string> = {
  saved: 'All changes saved',
  saving: 'Saving…',
  invalid: 'Not saved. Choose a value for each filter.',
  retrying: 'Not saved yet. The app keeps trying to reach the server.',
  refused: 'Not saved. The server refused this change.',
};

export const SAVE_FAILED_MESSAGE = 'Your view could not be saved. Try again.';

export const RENAME_FAILED_MESSAGE = 'Your view could not be renamed. Try again.';

export const DELETE_FAILED_MESSAGE = 'Your view could not be deleted. Try again.';

export const VIEW_DELETED_ELSEWHERE_MESSAGE = 'This view was deleted on another device.';

export function toOptionChoices(property: TaskViewProperty): FilterChoice<string>[] {
  const options = toOptions(property);
  return options.map(option => ({ value: option, label: optionLabels[option] ?? option }));
}

export function toFilterCountLabel(count: number): string {
  return toCountLabel('Filter', count, 'filter');
}

export function toSortCountLabel(count: number): string {
  return toCountLabel('Sort', count, 'sort');
}

export function toMatchCountText(matchCount: number, taskCount: number): string {
  return taskCount === 1
    ? `${matchCount} of 1 task matches`
    : `${matchCount} of ${taskCount} tasks match`;
}

function toCountLabel(label: string, count: number, unit: string): string {
  if (count === 0) {
    return label;
  }

  return count === 1 ? `${label}, 1 ${unit}` : `${label}, ${count} ${unit}s`;
}
