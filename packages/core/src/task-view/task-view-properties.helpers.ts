import { toUserDate } from '../day-and-time/user-date.helpers';
import { listTaskSkips } from '../skipped-task/skipped-task.helpers';
import { toDueMoment } from '../task/due-status.helpers';
import { toDueHere } from '../task/due-zone.helpers';
import { taskPrioritySchema } from '../task/task-priority.domain';
import { toTaskEstimateSeconds } from '../task/task-estimate.helpers';
import { type Due, taskStatusSchema } from '../task/task.domain';
import {
  checkboxField,
  dateField,
  idField,
  numberField,
  optionField,
  textField,
  valuesField,
} from '../list-query/list-field-types.helpers';
import type {
  TaskViewMoment,
  TaskViewProperty,
  TaskViewPropertyDefinition,
} from './task-view.domain';

export const taskViewProperties: Record<TaskViewProperty, TaskViewPropertyDefinition> = {
  title: textField(task => task.title),
  status: optionField(taskStatusSchema, task => task.status),
  priority: optionField(taskPrioritySchema, task => task.priority),
  category: valuesField(({ categoryId }) => (categoryId ? [categoryId] : [])),
  tags: valuesField(({ tagIds }) => tagIds ?? []),
  due: dateField(
    (task, moment) => (task.due === null ? null : toDueDay(task.due, moment)),
    (task, moment) => (task.due === null ? null : toDueOrder(task.due, moment))
  ),
  repeat: checkboxField(task => task.repeat !== null),
  estimate: numberField(task => toTaskEstimateSeconds(task.steps, task.groups)),
  steps: numberField(task => task.steps.length),
  createdAt: dateField(
    (task, moment) => toUserDate(moment.history, task.createdAt),
    task => task.createdAt
  ),
  skippedAt: dateField(
    (task, { history, skippedTasks }) => {
      const [skip] = listTaskSkips(task, skippedTasks);
      return skip === undefined ? null : toUserDate(history, skip.skippedAt);
    },
    (task, { skippedTasks }) => listTaskSkips(task, skippedTasks)[0]?.skippedAt ?? null
  ),
  id: idField(task => task.id),
  routine: checkboxField((task, moment) => moment.routineTaskIds.has(task.id)),
};

export function toDueDay(
  due: Due,
  { history, now }: Pick<TaskViewMoment, 'history' | 'now'>
): string {
  if (due.time === null) {
    return due.date;
  }

  const dueMoment = toDueMoment({ due, history, now }, due.time);
  const dueMomentText = dueMoment.toString();
  return toUserDate(history, dueMomentText);
}

function toDueOrder(due: Due, moment: TaskViewMoment): string {
  const { date, time } = toDueHere(due, moment);
  return `${date}T${time ?? '24:00'}`;
}
