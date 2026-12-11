import type { DayAndTimeHistory } from '../day-and-time/day-and-time.domain';
import { toDayAndTimeHistory, toUserDate } from '../day-and-time/user-date.helpers';
import { toDueStatus } from '../task/due-status.helpers';
import { toDueText } from '../task/due-text.helpers';
import type { Task } from '../task/task.domain';
import type { TaskListItem, TaskListItemsInput } from './task-screen.domain';

export function toTaskListItems({
  tasks,
  dayAndTimeHistory,
  deviceTimeZone,
  now,
}: TaskListItemsInput): TaskListItem[] {
  const history = toDayAndTimeHistory(dayAndTimeHistory, deviceTimeZone);
  return tasks.map(task => toTaskListItem(task, history, now));
}

function toTaskListItem(task: Task, history: DayAndTimeHistory, now: string): TaskListItem {
  if (task.due === null) {
    return { ...task, dueStatus: null, dueText: null };
  }

  const today = toUserDate(history, now);
  const dueStatus = toDueStatus({ due: task.due, history, now });
  const dueText = toDueText({ due: task.due, status: dueStatus, today });
  return { ...task, dueStatus, dueText };
}
