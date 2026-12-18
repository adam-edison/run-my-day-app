import { Temporal } from 'temporal-polyfill';

import { toUserDate } from '../day-and-time/user-date.helpers';
import type { Task, TaskStatus } from '../task/task.domain';
import { taskViewProperties } from './task-view-properties.helpers';
import { compareTaskViewValues, taskViewOperators } from './task-view-operators.helpers';
import type {
  TaskViewCondition,
  TaskViewContext,
  TaskViewGroup,
  TaskViewMoment,
  TaskViewOperand,
  TaskViewQuery,
  TaskViewResolvedOperand,
  TaskViewSort,
  TaskViewSortedTask,
  TaskViewSortValuePair,
} from './task-view.domain';

const hiddenStatuses = new Set<TaskStatus>(['inbox', 'archived']);

export function toTaskViewTasks<ViewTask extends Task>(
  { filter, sorts }: TaskViewQuery,
  tasks: ViewTask[],
  context: TaskViewContext
): ViewTask[] {
  const today = toUserDate(context.history, context.now);
  const moment: TaskViewMoment = { ...context, today };
  const shownTasks = tasks.filter(task => isShownByHiddenStatusRule(filter, task));
  const matchingTasks = shownTasks.filter(task => isGroupMatch(filter, task, moment));
  const sortedTasks: TaskViewSortedTask<ViewTask>[] = matchingTasks.map(task => ({
    task,
    values: sorts.map(sort => toSortValue(sort, task, moment)),
  }));
  sortedTasks.sort((first, second) => compareSortedTasks(first, second, sorts));
  return sortedTasks.map(sorted => sorted.task);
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

function isGroupMatch(group: TaskViewGroup, task: Task, moment: TaskViewMoment): boolean {
  if (group.conditions.length === 0) {
    return true;
  }

  return group.match === 'all'
    ? group.conditions.every(item => isItemMatch(item, task, moment))
    : group.conditions.some(item => isItemMatch(item, task, moment));
}

function isItemMatch(
  item: TaskViewCondition | TaskViewGroup,
  task: Task,
  moment: TaskViewMoment
): boolean {
  return item.type === 'group'
    ? isGroupMatch(item, task, moment)
    : isConditionMatch(item, task, moment);
}

function isConditionMatch(
  { property, operator, value }: TaskViewCondition,
  task: Task,
  moment: TaskViewMoment
): boolean {
  const propertyValue = taskViewProperties[property].read(task, moment);
  const operand = resolveOperand(value, moment);
  return taskViewOperators[operator](propertyValue, operand);
}

function resolveOperand(
  operand: TaskViewOperand | undefined,
  moment: TaskViewMoment
): TaskViewResolvedOperand {
  if (typeof operand !== 'object' || Array.isArray(operand)) {
    return operand;
  }

  const today = Temporal.PlainDate.from(moment.today);
  const date = today.add({ days: operand.daysFromToday });
  return date.toString();
}

function toSortValue({ property }: TaskViewSort, task: Task, moment: TaskViewMoment) {
  return taskViewProperties[property].sortValue(task, moment);
}

function compareSortedTasks(
  first: TaskViewSortedTask,
  second: TaskViewSortedTask,
  sorts: TaskViewSort[]
): number {
  for (const [position, { direction }] of sorts.entries()) {
    const values = {
      first: first.values[position] ?? null,
      second: second.values[position] ?? null,
    };
    const order = compareSortValues(values, direction);

    if (order !== 0) {
      return order;
    }
  }

  return Temporal.Instant.compare(first.task.createdAt, second.task.createdAt);
}

function compareSortValues(
  { first, second }: TaskViewSortValuePair,
  direction: TaskViewSort['direction']
): number {
  if (first === second) {
    return 0;
  }

  if (first === null) {
    return 1;
  }

  if (second === null) {
    return -1;
  }

  const order = compareTaskViewValues(first, second);
  return direction === 'ascending' ? order : -order;
}
