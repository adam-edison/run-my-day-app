import type { ListSort, ListSortEdit } from './list-query.domain';

export function toEditedSorts<Property extends string>(
  sorts: ListSort<Property>[],
  edit: ListSortEdit<Property>
): ListSort<Property>[] {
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
