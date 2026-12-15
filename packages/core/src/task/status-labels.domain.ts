import type { StepStatus, TaskStatus } from './task.domain';

export const taskStatusLabels: Record<TaskStatus, string> = {
  inbox: 'Inbox',
  backlog: 'Backlog',
  ready: 'Ready',
  started: 'Started',
  done: 'Done',
  canceled: 'Canceled',
};

export const stepStatusLabels: Record<StepStatus, string> = {
  ready: 'Ready',
  current: 'Current',
  background: 'Background',
  interrupted: 'Interrupted',
  done: 'Done',
  skipped: 'Skipped',
};
