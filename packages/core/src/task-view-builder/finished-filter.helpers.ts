import {
  hasUnfinishedListCondition,
  toFinishedListFilter,
} from '../list-query/finished-filter.helpers';
import type { TaskViewGroup } from '../task-view/task-view.domain';
import { taskViewFieldSet } from './filter-conditions.helpers';

export function toFinishedFilter(group: TaskViewGroup): TaskViewGroup {
  return toFinishedListFilter(taskViewFieldSet, group);
}

export function hasUnfinishedCondition(group: TaskViewGroup): boolean {
  return hasUnfinishedListCondition(taskViewFieldSet, group);
}
