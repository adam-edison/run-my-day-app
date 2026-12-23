import { Temporal } from 'temporal-polyfill';

import { toUserDate } from '../day-and-time/user-date.helpers';
import { toQueriedItems } from '../list-query/list-items.helpers';
import type { Task, TaskStatus } from '../task/task.domain';
import { taskViewProperties } from './task-view-properties.helpers';
import type {
  TaskViewCondition,
  TaskViewContext,
  TaskViewGroup,
  TaskViewMoment,
  TaskViewQuery,
} from './task-view.domain';

const hiddenStatuses = new Set<TaskStatus>(['archived']);

export function toTaskViewTasks<ViewTask extends Task>(
  { filter, sorts }: TaskViewQuery,
  tasks: ViewTask[],
  context: TaskViewContext
): ViewTask[] {
  const today = toUserDate(context.history, context.now);
  const moment: TaskViewMoment = { ...context, today };
  const shownTasks = tasks.filter(task => isShownByHiddenStatusRule(filter, task));
  return toQueriedItems({ filter, sorts }, shownTasks, {
    fields: taskViewProperties,
    moment,
    compareTies: (first, second) => Temporal.Instant.compare(first.createdAt, second.createdAt),
  });
}

export function toUnarchivedTasks<ViewTask extends Task>(tasks: ViewTask[]): ViewTask[] {
  return tasks.filter(task => task.status !== 'archived');
}

function isShownByHiddenStatusRule(filter: TaskViewGroup, task: Task): boolean {
  return !hiddenStatuses.has(task.status) || isStatusNamed(filter, task.status);
}

function isStatusNamed(group: TaskViewGroup, status: TaskStatus): boolean {
  return group.conditions.some(item =>
    item.type === 'group' ? isStatusNamed(item, status) : isStatusCondition(item, status)
  );
}

function isStatusCondition(
  { property, operator, value }: TaskViewCondition,
  status: TaskStatus
): boolean {
  const isStatusIs = operator === 'is' && value === status;
  const isStatusInList = operator === 'isAnyOf' && Array.isArray(value) && value.includes(status);
  return property === 'status' && (isStatusIs || isStatusInList);
}
