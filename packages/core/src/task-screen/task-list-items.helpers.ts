import { toCalendarDate, toDayAndTimeHistory } from '../day-and-time/user-date.helpers';
import { toDueStatus } from '../task/due-status.helpers';
import { toDueText } from '../task/due-text.helpers';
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
  const calendarToday = toCalendarDate(history, now);
  return tasks.map(task => toTaskListItem(task, { history, now, calendarToday }));
}

function toTaskListItem(task: Task, { history, now, calendarToday }: TaskListMoment): TaskListItem {
  const { status, due } = task;
  const isNeverDue = due === null || isLockedStatus(status);
  return {
    ...task,
    dueStatus: isNeverDue ? null : toDueStatus({ due, history, now }),
    dueText: due === null ? null : toDueText({ due, calendarToday }),
  };
}
