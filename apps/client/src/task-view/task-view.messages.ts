import { taskStatusLabels } from '@run-my-day/core/task';
import type { TaskViewLimit, TaskViewProperty, TaskViewSort } from '@run-my-day/core/task-view';
import type { TaskViewSaveStatus } from '@run-my-day/core/task-view-picker';

import { toSortCountText } from '../list-query/list-query.messages';
import { PRIORITY_MENU_LABELS } from '../task/task.messages';

export const FILTER_PROPERTY_LABELS: Record<TaskViewProperty, string> = {
  title: 'Title',
  status: 'Status',
  priority: 'Priority',
  category: 'Category',
  tags: 'Tags',
  due: 'Due',
  repeat: 'Repeats',
  estimate: 'Estimate',
  steps: 'Steps',
  createdAt: 'Created',
  id: 'Task',
  routine: 'In a routine',
};

export const FILTER_PROPERTY_ORDER: readonly TaskViewProperty[] = [
  'title',
  'status',
  'priority',
  'category',
  'tags',
  'due',
  'repeat',
  'estimate',
  'steps',
  'createdAt',
  'routine',
  'id',
];

export const FILTER_OPTION_LABELS: Record<string, string> = {
  ...taskStatusLabels,
  ...PRIORITY_MENU_LABELS,
};

export const SORT_PROPERTY_LABELS: Record<TaskViewSort['property'], string> = {
  ...FILTER_PROPERTY_LABELS,
  manual: 'Manual',
};

export const SORT_PROPERTY_ORDER: readonly TaskViewSort['property'][] = [
  'title',
  'status',
  'priority',
  'due',
  'repeat',
  'estimate',
  'steps',
  'createdAt',
  'routine',
];

export const VIEW_SAVE_STATUS_TEXTS: Record<TaskViewSaveStatus, string> = {
  saved: 'All changes saved',
  saving: 'Saving…',
  invalid: 'Not saved. Choose a value for each filter.',
  refused: 'Not saved. The server refused this change.',
};

export const VIEW_SAVED_ON_DEVICE_TEXT = 'Saved on this device.';

export const SAVE_FAILED_MESSAGE = 'Your view could not be saved. Try again.';

export const RENAME_FAILED_MESSAGE = 'Your view could not be renamed. Try again.';

export const DELETE_FAILED_MESSAGE = 'Your view could not be deleted. Try again.';

export const VIEW_DELETED_ELSEWHERE_MESSAGE = 'This view was deleted on another device.';

export const LIMIT_PROBLEM_MESSAGE = 'Use a number from 1 to 9999.';

export const LIMIT_UNIT_CHOICES: readonly {
  value: TaskViewLimit['unit'] | 'none';
  label: string;
}[] = [
  { value: 'none', label: 'No limit' },
  { value: 'tasks', label: 'Tasks' },
  { value: 'steps', label: 'Steps' },
  { value: 'minutes', label: 'Minutes' },
];

const LIMIT_UNIT_TEXTS: Record<TaskViewLimit['unit'], [one: string, several: string]> = {
  tasks: ['task', 'tasks'],
  steps: ['step', 'steps'],
  minutes: ['min', 'min'],
};

export function toLimitUnitText({ unit, count }: TaskViewLimit): string {
  const [one, several] = LIMIT_UNIT_TEXTS[unit];
  return count === 1 ? one : several;
}

export function toViewDeleteDetail(routineNames: string[]): string | undefined {
  if (routineNames.length === 0) {
    return undefined;
  }

  const list = new Intl.ListFormat('en', { type: 'conjunction' });
  const quotedNames = routineNames.map(name => `"${name}"`);
  const names = list.format(quotedNames);
  const routines = routineNames.length === 1 ? 'the routine' : 'the routines';
  return `This also removes the view from ${routines} ${names}.`;
}

export function toSortText(sortCount: number, isManual: boolean): string {
  return isManual ? SORT_PROPERTY_LABELS.manual : toSortCountText(sortCount);
}

export function toMatchCountText(matchCount: number, taskCount: number): string {
  return taskCount === 1
    ? `${matchCount} of 1 task matches`
    : `${matchCount} of ${taskCount} tasks match`;
}

export function toViewLabel(name: string, count: number): string {
  return count === 1 ? `View, ${name}, 1 task` : `View, ${name}, ${count} tasks`;
}
