import { Temporal } from 'temporal-polyfill';

import { isLockedStatus } from './task-lock.helpers';
import type { Task } from './task.domain';

export function isPlayedOn(task: Task, today: string): boolean {
  return !isLockedStatus(task.status) && !isDueAfter(task, today);
}

export function isForLaterDay(task: Task, today: string): boolean {
  return !isLockedStatus(task.status) && isDueAfter(task, today);
}

function isDueAfter({ due }: Task, today: string): boolean {
  return due !== null && Temporal.PlainDate.compare(due.date, today) > 0;
}
