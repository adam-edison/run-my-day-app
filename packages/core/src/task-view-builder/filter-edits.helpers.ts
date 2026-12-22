import { toEditedListFilter } from '../list-query/filter-edits.helpers';
import type { TaskViewGroup } from '../task-view/task-view.domain';
import { taskViewFieldSet } from './filter-conditions.helpers';
import type { TaskViewFilterEdit } from './task-view-builder.domain';

export { isGroupAllowedIn, toConditionCount } from '../list-query/filter-edits.helpers';

export function toEditedFilter(filter: TaskViewGroup, edit: TaskViewFilterEdit): TaskViewGroup {
  return toEditedListFilter(taskViewFieldSet, filter, edit);
}
