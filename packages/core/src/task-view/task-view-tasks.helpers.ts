import { toUserDate } from '../day-and-time/user-date.helpers';
import { withNestedTags } from '../label/label-references.helpers';
import { toMatchingItems, toSortedItems } from '../list-query/list-items.helpers';
import type { ListEngine, ListSort } from '../list-query/list-query.domain';
import type { Task, TaskStatus } from '../task/task.domain';
import { compareByCreation, isManualSort, toManuallyOrderedTasks } from './manual-order.helpers';
import { listPlayedTasks, toTasksWithinLimit } from './task-view-limit.helpers';
import { taskViewProperties } from './task-view-properties.helpers';
import {
  manualSortProperty,
  type OrderedTaskViewQuery,
  type SortableProperty,
  type TaskViewCondition,
  type TaskViewContext,
  type TaskViewGroup,
  type TaskViewMoment,
  type TaskViewProperty,
  type TaskViewSort,
} from './task-view.domain';

const hiddenStatuses: TaskStatus[] = ['archived'];

export function toTaskViewTasks<ViewTask extends Task>(
  query: OrderedTaskViewQuery,
  tasks: ViewTask[],
  context: TaskViewContext
): ViewTask[] {
  const matchingTasks = toMatchingTasks(query.filter, tasks, context);
  const sortedTasks = toSortedTasks(query, matchingTasks, context);
  const { limit = null } = query;

  if (limit === null) {
    return sortedTasks;
  }

  const today = toUserDate(context.history, context.now);
  const playedTasks = listPlayedTasks(sortedTasks, { ...context, today });
  return toTasksWithinLimit(playedTasks, limit);
}

export function toMatchingTasks<ViewTask extends Task>(
  filter: TaskViewGroup,
  tasks: ViewTask[],
  context: TaskViewContext
): ViewTask[] {
  const hidden = toHiddenStatuses(filter);
  const shownTasks = tasks.filter(task => !hidden.includes(task.status));
  const nestedFilter = withNestedTags(filter, context.labels);
  const engine = toEngine(context);
  return toMatchingItems(nestedFilter, shownTasks, engine);
}

export function toSortedTasks<ViewTask extends Task>(
  { sorts, manualOrder = [] }: Omit<OrderedTaskViewQuery, 'filter'>,
  tasks: ViewTask[],
  context: TaskViewContext
): ViewTask[] {
  const fieldSorts = sorts.filter(isFieldSort);
  const engine = toEngine(context);
  const sortedTasks = toSortedItems(fieldSorts, tasks, engine);
  return isManualSort(sorts) ? toManuallyOrderedTasks(sortedTasks, manualOrder) : sortedTasks;
}

export function toHiddenStatuses(filter: TaskViewGroup): TaskStatus[] {
  return hiddenStatuses.filter(status => !isStatusNamed(filter, status));
}

export function toUnarchivedTasks<ViewTask extends Task>(tasks: ViewTask[]): ViewTask[] {
  return tasks.filter(task => task.status !== 'archived');
}

function toEngine(context: TaskViewContext): ListEngine<Task, TaskViewMoment, TaskViewProperty> {
  const today = toUserDate(context.history, context.now);
  return {
    fields: taskViewProperties,
    moment: { ...context, today },
    compareTies: compareByCreation,
  };
}

function isFieldSort(sort: TaskViewSort): sort is ListSort<SortableProperty> {
  return sort.property !== manualSortProperty;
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
