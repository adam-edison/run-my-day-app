import type { TaskStatus } from '@run-my-day/core/task';

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  inbox: 'Inbox',
  backlog: 'Backlog',
  ready: 'Ready',
  started: 'Started',
  done: 'Done',
  canceled: 'Canceled',
};
