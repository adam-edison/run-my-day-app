import { toDayAndTimeHistory, toUserDate, toVersionAt } from '../day-and-time/user-date.helpers';
import { skipReasonTexts } from '../skipped-task/skipped-task.helpers';
import { toDueStatus } from '../task/due-status.helpers';
import { toRowDueText } from '../task/due-text.helpers';
import { toDueHere } from '../task/due-zone.helpers';
import { isLockedStatus } from '../task/task-lock.helpers';
import type { Task } from '../task/task.domain';
import type { TaskListItem, TaskListItemsInput, TaskListMoment } from './task-screen.domain';

export function toTaskListItems({
  tasks,
  skippedTasks,
  dayAndTimeHistory,
  deviceTimeZone,
  now,
}: TaskListItemsInput): TaskListItem[] {
  const history = toDayAndTimeHistory(dayAndTimeHistory, deviceTimeZone);
  const today = toUserDate(history, now);
  const { dayStartsAt } = toVersionAt(history, now);
  const skipPairs = skippedTasks.map(
    ({ taskId, reason }) => [taskId, skipReasonTexts[reason]] as const
  );
  const skipTexts = new Map(skipPairs);
  return tasks.map(task => ({
    ...toDatedTask(task, { history, now, today, dayStartsAt }),
    skipText: skipTexts.get(task.id) ?? null,
  }));
}

function toDatedTask(
  task: Task,
  { history, now, today, dayStartsAt }: TaskListMoment
): Omit<TaskListItem, 'skipText'> {
  const { status, due } = task;
  const dueHere = due === null ? null : toDueHere(due, { history, now });
  const isNeverDue = due === null || isLockedStatus(status);
  return {
    ...task,
    dueStatus: isNeverDue ? null : toDueStatus({ due, history, now }),
    dueText: dueHere === null ? null : toRowDueText({ due: dueHere, today, dayStartsAt }),
  };
}
