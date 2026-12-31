import { toUserDate } from '../day-and-time/user-date.helpers';
import { withNestedTags } from '../label/label-references.helpers';
import { toQueriedItems } from '../list-query/list-items.helpers';
import type { ListSort } from '../list-query/list-query.domain';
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
  type TaskViewSort,
} from './task-view.domain';

const hiddenStatuses: TaskStatus[] = ['archived'];

export function toTaskViewTasks<ViewTask extends Task>(
  { filter, sorts, manualOrder = [], limit = null }: OrderedTaskViewQuery,
  tasks: ViewTask[],
  context: TaskViewContext
): ViewTask[] {
  const today = toUserDate(context.history, context.now);
  const moment: TaskViewMoment = { ...context, today };
  const hidden = toHiddenStatuses(filter);
  const shownTasks = tasks.filter(task => !hidden.includes(task.status));
  const fieldSorts = sorts.filter(isFieldSort);
  const query = { filter: withNestedTags(filter, context.labels), sorts: fieldSorts };
  const viewTasks = toQueriedItems(query, shownTasks, {
    fields: taskViewProperties,
    moment,
    compareTies: compareByCreation,
  });
  const ordered = isManualSort(sorts) ? toManuallyOrderedTasks(viewTasks, manualOrder) : viewTasks;

  if (limit === null) {
    return ordered;
  }

  const playedTasks = listPlayedTasks(ordered, moment);
  return toTasksWithinLimit(playedTasks, limit);
}

export function toHiddenStatuses(filter: TaskViewGroup): TaskStatus[] {
  return hiddenStatuses.filter(status => !isStatusNamed(filter, status));
}

export function toUnarchivedTasks<ViewTask extends Task>(tasks: ViewTask[]): ViewTask[] {
  return tasks.filter(task => task.status !== 'archived');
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
