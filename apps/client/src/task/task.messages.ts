import type { TaskPriority, TaskStatus } from '@run-my-day/core/task';

import type { AddFormTexts } from '../form/form.domain';

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  inbox: 'Inbox',
  backlog: 'Backlog',
  ready: 'Ready',
  started: 'Started',
  done: 'Done',
  canceled: 'Canceled',
};

export const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = {
  none: 'No priority',
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  urgent: 'Urgent',
};

export const ADD_TASK_TEXTS: AddFormTexts = {
  formLabel: 'Add a task',
  fieldLabel: 'Task title',
  placeholder: 'Add a task, press Enter',
  addingMessage: 'Adding task…',
  unconfirmedMessage: 'The server did not confirm the task. Refresh to check whether it was added.',
  refreshTitle: 'Refresh tasks',
};
