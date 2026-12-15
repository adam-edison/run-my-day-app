import { z } from 'zod';

import type { TaskViewCondition, TaskViewGroup } from '../task-view/task-view.domain';
import { toValueKind } from './filter-conditions.helpers';
import type { TaskViewFilterItem } from './task-view-builder.domain';

export function toFinishedFilter(group: TaskViewGroup): TaskViewGroup {
  const items = group.conditions.map(item =>
    item.type === 'group' ? toFinishedFilter(item) : item
  );
  const conditions = items.filter(isFinishedItem);
  return { ...group, conditions };
}

export function hasUnfinishedCondition(group: TaskViewGroup): boolean {
  return group.conditions.some(item =>
    item.type === 'group' ? hasUnfinishedCondition(item) : !isFinishedCondition(item)
  );
}

function isFinishedItem(item: TaskViewFilterItem): boolean {
  return item.type === 'group' ? item.conditions.length > 0 : isFinishedCondition(item);
}

const isoDateSchema = z.iso.date();

function isFinishedCondition({ property, operator, value }: TaskViewCondition): boolean {
  const valueKind = toValueKind(property, operator);

  if (valueKind === 'none') {
    return true;
  }

  if (valueKind === 'date' && typeof value === 'string') {
    return isoDateSchema.safeParse(value).success;
  }

  const isEmptyList = Array.isArray(value) && value.length === 0;
  return value !== undefined && value !== '' && !isEmptyList;
}
