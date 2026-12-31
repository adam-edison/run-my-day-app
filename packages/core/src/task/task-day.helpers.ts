import { isAfter } from './next-occurrence.helpers';
import { toDueHere } from './due-zone.helpers';
import { isLockedStatus } from './task-lock.helpers';
import type { DayMoment, Task } from './task.domain';

export function isPlayedOn(task: Task, moment: DayMoment): boolean {
  return !isLockedStatus(task.status) && !isDueAfterToday(task, moment);
}

export function isNotDueYet(task: Task, moment: DayMoment): boolean {
  return !isLockedStatus(task.status) && isDueAfterToday(task, moment);
}

function isDueAfterToday({ due }: Task, moment: DayMoment): boolean {
  return due !== null && isAfter(toDueHere(due, moment).date, moment.today);
}
