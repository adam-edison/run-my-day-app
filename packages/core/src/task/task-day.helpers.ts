import { isAfter } from './next-occurrence.helpers';
import { toDueHere } from './due-zone.helpers';
import { isLockedStatus } from './task-lock.helpers';
import type { DayMoment, Task } from './task.domain';

export function isPlayedOn(task: Task, moment: DayMoment): boolean {
  return !isLockedStatus(task.status) && !isWaitingForDueDate(task, moment);
}

export function isNotDueYet(task: Task, moment: DayMoment): boolean {
  return !isLockedStatus(task.status) && isWaitingForDueDate(task, moment);
}

function isWaitingForDueDate({ due, extraCompletions }: Task, moment: DayMoment): boolean {
  const isDueLater = due !== null && isAfter(toDueHere(due, moment).date, moment.today);
  return isDueLater && extraCompletions !== true;
}
