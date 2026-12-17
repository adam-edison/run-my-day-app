import type { TaskViewSort } from '../task-view/task-view.domain';
import type { TaskViewSortEdit } from './task-view-builder.domain';

export function toEditedSorts(sorts: TaskViewSort[], edit: TaskViewSortEdit): TaskViewSort[] {
  if (edit.type === 'sortAdded') {
    const isSorted = sorts.some(sort => sort.property === edit.property);
    return isSorted ? sorts : [...sorts, { property: edit.property, direction: 'ascending' }];
  }

  if (edit.type === 'sortChanged') {
    const isSortedElsewhere = sorts.some(
      (sort, index) => index !== edit.index && sort.property === edit.sort.property
    );
    return isSortedElsewhere
      ? sorts
      : sorts.map((sort, index) => (index === edit.index ? edit.sort : sort));
  }

  return sorts.filter((_sort, index) => index !== edit.index);
}
