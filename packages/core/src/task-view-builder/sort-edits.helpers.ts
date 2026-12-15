import type { TaskViewSort } from '../task-view/task-view.domain';
import type { TaskViewSortEdit } from './task-view-builder.domain';

export function toEditedSorts(sorts: TaskViewSort[], edit: TaskViewSortEdit): TaskViewSort[] {
  if (edit.type === 'sortAdded') {
    return [...sorts, { property: edit.property, direction: 'ascending' }];
  }

  if (edit.type === 'sortChanged') {
    return sorts.map((sort, index) => (index === edit.index ? edit.sort : sort));
  }

  return sorts.filter((_sort, index) => index !== edit.index);
}
