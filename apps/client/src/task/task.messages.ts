import type { TaskPriority, TaskRejection } from '@run-my-day/core/task';

import type { AddFormTexts } from '../form/form.domain';
import type { QuickAddTexts } from '../form/quick-add-box.domain';
import type { PriorityMark } from './priority.domain';

const TASK_SAVE_ERRORS: Record<TaskRejection, string> = {
  invalidTitle: 'The server rejected this title. Edit it and try again.',
  unauthorized: 'Your session expired, so this task was not added. Add it again.',
  forbidden: 'You do not have permission to add tasks.',
};

export function toTaskSaveError(rejection: TaskRejection | null): string | null {
  return rejection === null ? null : TASK_SAVE_ERRORS[rejection];
}

const UNCONFIRMED_TASK = 'The server did not confirm the task.';

export const TASKS_REFRESH_UNCONFIRMED_MESSAGE = `${UNCONFIRMED_TASK} Refresh to check whether it was added.`;

export const CAPTURE_UNCONFIRMED_MESSAGE = `${UNCONFIRMED_TASK} Open Tasks to check whether it was added.`;

export const ADD_TASK_TEXTS: AddFormTexts = {
  formLabel: 'Add a task',
  fieldLabel: 'Task title',
  placeholder: 'Add a task, press Enter',
  savingMessage: 'Adding task…',
};

export const QUICK_ADD_TASK_TEXTS: QuickAddTexts = {
  ...ADD_TASK_TEXTS,
  placeholder: 'Type here to create a task',
  addLabel: 'Add task',
};

export const PRIORITY_MARKS: Record<TaskPriority, PriorityMark> = {
  urgent: { text: 'P1', spoken: 'Priority 1, Urgent' },
  high: { text: 'P2', spoken: 'Priority 2, High' },
  medium: { text: 'P3', spoken: 'Priority 3, Medium' },
  low: { text: 'P4', spoken: 'Priority 4, Low' },
  none: { text: '', spoken: 'No priority' },
};

export const PRIORITY_MENU_LABELS: Record<TaskPriority, string> = {
  urgent: 'P1 - Urgent',
  high: 'P2 - High',
  medium: 'P3 - Medium',
  low: 'P4 - Low',
  none: 'No priority',
};

export const REPEAT_NEEDS_DATE_REASON = 'choose a date first';
