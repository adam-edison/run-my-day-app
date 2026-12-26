import { toDayAndTimeHistory, toUserDate, toVersionAt } from '../day-and-time/user-date.helpers';
import { toDueStatus } from '../task/due-status.helpers';
import { toRowDueText } from '../task/due-text.helpers';
import { toRowRepeatEndText, toRowRepeatText } from '../task/task-details-text.helpers';
import { isLockedStatus } from '../task/task-lock.helpers';
import type { Task } from '../task/task.domain';
import type { TaskListItem, TaskListItemsInput, TaskListMoment } from './task-screen.domain';

export function toTaskListItems({
  tasks,
  dayAndTimeHistory,
  deviceTimeZone,
  now,
}: TaskListItemsInput): TaskListItem[] {
  const history = toDayAndTimeHistory(dayAndTimeHistory, deviceTimeZone);
  const today = toUserDate(history, now);
  const { dayStartsAt } = toVersionAt(history, now);
  return tasks.map(task => toTaskListItem(task, { history, now, today, dayStartsAt }));
}

function toTaskListItem(
  task: Task,
  { history, now, today, dayStartsAt }: TaskListMoment
): TaskListItem {
  const { status, due, repeat } = task;
  const isNeverDue = due === null || isLockedStatus(status);
  return {
    ...task,
    dueStatus: isNeverDue ? null : toDueStatus({ due, history, now }),
    dueText: due === null ? null : toRowDueText({ due, today, dayStartsAt }),
    repeatText: repeat === null ? null : toRowRepeatText(repeat),
    repeatEndText: repeat === null ? '' : toRowRepeatEndText(repeat, today),
  };
}
