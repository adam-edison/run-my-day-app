import { toUserDate } from '../day-and-time/user-date.helpers';
import { toTaskEstimateSeconds } from '../task/task-estimate.helpers';
import { taskStatusSchema } from '../task/task.domain';
import {
  checkboxProperty,
  dateProperty,
  idProperty,
  numberProperty,
  optionProperty,
  textProperty,
} from './task-view-property-types.helpers';
import type { TaskViewProperty, TaskViewPropertyDefinition } from './task-view.domain';

export const taskViewProperties: Record<TaskViewProperty, TaskViewPropertyDefinition> = {
  title: textProperty(task => task.title),
  status: optionProperty(taskStatusSchema, task => task.status),
  due: dateProperty(
    task => task.due?.date ?? null,
    task => (task.due === null ? null : `${task.due.date}T${task.due.time ?? '24:00'}`)
  ),
  repeat: checkboxProperty(task => task.repeat !== null),
  estimate: numberProperty(task => toTaskEstimateSeconds(task.steps)),
  steps: numberProperty(task => task.steps.length),
  createdAt: dateProperty(
    (task, moment) => toUserDate(moment.history, task.createdAt),
    task => task.createdAt
  ),
  id: idProperty(task => task.id),
  routine: checkboxProperty((task, moment) => moment.routineTaskIds.has(task.id)),
};
