import { toCalendarDate, toDayAndTimeHistory } from '../day-and-time/user-date.helpers';
import { toDueStatus } from '../task/due-status.helpers';
import { toDueText, toMonthDayText } from '../task/due-text.helpers';
import { toShortRepeatText } from '../task/repeat-text.helpers';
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
  const repeatText = task.repeat === null ? null : toShortRepeatText(task.repeat);
  const { repeat, lastCompletedAt } = task;
  const isDoneBefore = repeat !== null && lastCompletedAt !== null;
  const lastDoneText = isDoneBefore
    ? toLastDoneText(lastCompletedAt, history, calendarToday)
    : null;

  if (task.due === null) {
    return { ...task, dueStatus: null, dueText: null, repeatText, lastDoneText };
  }

  const dueInput = { due: task.due, history, now };
  const dueStatus = toDueStatus(dueInput);
  const dueText = toDueText({ due: task.due, calendarToday });
  return { ...task, dueStatus, dueText, repeatText, lastDoneText };
}

function toLastDoneText(
  lastCompletedAt: string,
  history: TaskListMoment['history'],
  calendarToday: string
): string {
  const doneDate = toCalendarDate(history, lastCompletedAt);
  return `last done ${toMonthDayText(doneDate, calendarToday)}`;
}
