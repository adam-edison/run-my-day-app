import { Temporal } from 'temporal-polyfill';

import { toUserDate } from '../day-and-time/user-date.helpers';
import type { Task } from '../task/task.domain';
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

export function toTaskViewTasks<ViewTask extends Task>(
  { filter, sorts }: TaskViewQuery,
  tasks: ViewTask[],
  context: TaskViewContext
): ViewTask[] {
  const today = toUserDate(context.history, context.now);
  const moment: TaskViewMoment = { ...context, today };
  const matchingTasks = tasks.filter(task => isGroupMatch(filter, task, moment));
  const sortedTasks: TaskViewSortedTask<ViewTask>[] = matchingTasks.map(task => ({
    task,
    values: sorts.map(sort => toSortValue(sort, task, moment)),
  }));
  sortedTasks.sort((first, second) => compareSortedTasks(first, second, sorts));
  return sortedTasks.map(sorted => sorted.task);
}

export function resolveTaskViewOperand(
  operand: TaskViewOperand | undefined,
  today: string
): TaskViewResolvedOperand {
  if (typeof operand !== 'object' || Array.isArray(operand)) {
    return operand;
  }

  const date = Temporal.PlainDate.from(today).add({ days: operand.daysFromToday });
  return date.toString();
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
  const operand = resolveTaskViewOperand(value, moment.today);
  return taskViewOperators[operator](propertyValue, operand);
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
