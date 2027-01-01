import { taskStatusLabels } from '@run-my-day/core/task';
import type { TaskViewLimit, TaskViewProperty, TaskViewSort } from '@run-my-day/core/task-view';
import type { TaskViewSaveStatus } from '@run-my-day/core/task-view-picker';

import { toSortCountText } from '../list-query/list-query.messages';
import { PRIORITY_MENU_LABELS } from '../task/task.messages';
import type { ViewUses } from './view-uses.domain';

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
  skippedAt: 'Skipped',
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
  'skippedAt',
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
  'skippedAt',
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
  { value: 'minutes', label: 'Minutes' },
];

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

export const USES_NOT_READ_MESSAGE = 'This takes it out of every routine and block that has it.';

export function toViewUsesText({ routineNames, blockNames }: ViewUses): string {
  const uses = [...listUses('routine', routineNames), ...listUses('block', blockNames)];
  return uses.length === 0 ? '' : `This also takes the view out of ${uses.join(', and ')}.`;
}

function listUses(noun: string, names: string[]): string[] {
  if (names.length === 0) {
    return [];
  }

  return [`the ${names.length === 1 ? noun : `${noun}s`} ${toNameList(names)}`];
}

function toNameList(names: string[]): string {
  const last = names.at(-1) ?? '';

  if (names.length < 3) {
    return names.join(' and ');
  }

  return `${names.slice(0, -1).join(', ')}, and ${last}`;
}
