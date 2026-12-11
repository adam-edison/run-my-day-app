import { toDayAndTimeHistory, toUserDate } from '../day-and-time/user-date.helpers';
import { toDueDay, toDueStatus } from '../task/due-status.helpers';
import { toDueText } from '../task/due-text.helpers';
import { toRepeatText } from '../task/repeat-text.helpers';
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
  return tasks.map(task => toTaskListItem(task, { history, now, today }));
}

function toTaskListItem(task: Task, { history, now, today }: TaskListMoment): TaskListItem {
  const repeatText = task.repeat === null ? null : toRepeatText(task.repeat);

  if (task.due === null) {
    return { ...task, dueStatus: null, dueText: null, repeatText };
  }

  const dueInput = { due: task.due, history, now };
  const dueStatus = toDueStatus(dueInput);
  const dueDay = toDueDay(dueInput);
  const dueText = toDueText({ due: task.due, dueDay, today });
  return { ...task, dueStatus, dueText, repeatText };
}
