import { z } from 'zod';

import { toListValueKind } from './filter-conditions.helpers';
import type { ListCondition, ListFieldSet, ListFilterItem, ListGroup } from './list-query.domain';
import { hasRangeEnd, toNumberRange } from './number-range.helpers';

export function toFinishedListFilter<Property extends string>(
  fieldSet: ListFieldSet<Property>,
  group: ListGroup<Property>
): ListGroup<Property> {
  const items = group.conditions.map(item =>
    item.type === 'group' ? toFinishedListFilter(fieldSet, item) : item
  );
  const conditions = items.filter(item => isFinishedItem(fieldSet, item));
  return { ...group, conditions };
}

export function hasUnfinishedListCondition<Property extends string>(
  fieldSet: ListFieldSet<Property>,
  group: ListGroup<Property>
): boolean {
  return group.conditions.some(item =>
    item.type === 'group'
      ? hasUnfinishedListCondition(fieldSet, item)
      : !isFinishedCondition(fieldSet, item)
  );
}

function isFinishedItem<Property extends string>(
  fieldSet: ListFieldSet<Property>,
  item: ListFilterItem<Property>
): boolean {
  return item.type === 'group' ? item.conditions.length > 0 : isFinishedCondition(fieldSet, item);
}

const isoDateSchema = z.iso.date();

function isFinishedCondition<Property extends string>(
  fieldSet: ListFieldSet<Property>,
  { property, operator, value }: ListCondition<Property>
): boolean {
  const valueKind = toListValueKind(fieldSet, property, operator);

  if (valueKind === 'none') {
    return true;
  }

  if (valueKind === 'date' && typeof value === 'string') {
    return isoDateSchema.safeParse(value).success;
  }

  if (valueKind === 'numberRange') {
    const range = toNumberRange(value);
    return hasRangeEnd(range);
  }

  const isEmptyList = Array.isArray(value) && value.length === 0;
  return value !== undefined && value !== '' && !isEmptyList;
}
