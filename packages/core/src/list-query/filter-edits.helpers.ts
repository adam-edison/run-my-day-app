import { toChangedListCondition, toNewListCondition } from './filter-conditions.helpers';
import type {
  ListConditionEdit,
  ListFieldSet,
  ListFilterEdit,
  ListFilterItem,
  ListFilterPlace,
  ListGroup,
} from './list-query.domain';

const maxGroupDepth = 3;

export function toEditedListFilter<Property extends string>(
  fieldSet: ListFieldSet<Property>,
  filter: ListGroup<Property>,
  edit: ListFilterEdit<Property>
): ListGroup<Property> {
  if (edit.type === 'conditionAdded') {
    const condition = toNewListCondition(fieldSet, fieldSet.firstProperty);
    return addItem(filter, edit.groupPath, condition);
  }

  if (edit.type === 'groupAdded') {
    return addGroup(fieldSet, filter, edit.groupPath);
  }

  if (edit.type === 'itemRemoved') {
    return removeItem(filter, edit.place);
  }

  if (edit.type === 'matchChanged') {
    return updateGroup(filter, edit.groupPath, group => ({ ...group, match: edit.match }));
  }

  if (edit.type === 'conditionChanged') {
    return changeCondition(fieldSet, filter, edit);
  }

  return { type: 'group', match: 'all', conditions: [] };
}

export function isGroupAllowedIn(groupPath: number[]): boolean {
  return groupPath.length + 2 <= maxGroupDepth;
}

export function toConditionCount(group: ListGroup<string>): number {
  const counts = group.conditions.map(item =>
    item.type === 'condition' ? 1 : toConditionCount(item)
  );
  return counts.reduce((total, count) => total + count, 0);
}

function addGroup<Property extends string>(
  fieldSet: ListFieldSet<Property>,
  filter: ListGroup<Property>,
  groupPath: number[]
): ListGroup<Property> {
  if (!isGroupAllowedIn(groupPath)) {
    return filter;
  }

  const condition = toNewListCondition(fieldSet, fieldSet.firstProperty);
  const group: ListGroup<Property> = { type: 'group', match: 'all', conditions: [condition] };
  return addItem(filter, groupPath, group);
}

function addItem<Property extends string>(
  filter: ListGroup<Property>,
  groupPath: number[],
  item: ListFilterItem<Property>
): ListGroup<Property> {
  return updateGroup(filter, groupPath, group => ({
    ...group,
    conditions: [...group.conditions, item],
  }));
}

function removeItem<Property extends string>(
  filter: ListGroup<Property>,
  { groupPath, index }: ListFilterPlace
): ListGroup<Property> {
  const shortened = updateGroup(filter, groupPath, group => ({
    ...group,
    conditions: group.conditions.filter((_item, itemIndex) => itemIndex !== index),
  }));
  return withoutEmptyGroups(shortened);
}

function withoutEmptyGroups<Property extends string>(
  group: ListGroup<Property>
): ListGroup<Property> {
  const items = group.conditions.map(item =>
    item.type === 'group' ? withoutEmptyGroups(item) : item
  );
  const conditions = items.filter(item => item.type === 'condition' || item.conditions.length > 0);
  return { ...group, conditions };
}

function changeCondition<Property extends string>(
  fieldSet: ListFieldSet<Property>,
  filter: ListGroup<Property>,
  { place: { groupPath, index }, change }: ListConditionEdit<Property>
): ListGroup<Property> {
  return updateGroup(filter, groupPath, group => ({
    ...group,
    conditions: group.conditions.map((item, itemIndex) =>
      itemIndex === index && item.type === 'condition'
        ? toChangedListCondition(fieldSet, item, change)
        : item
    ),
  }));
}

function updateGroup<Property extends string>(
  group: ListGroup<Property>,
  groupPath: number[],
  update: (group: ListGroup<Property>) => ListGroup<Property>
): ListGroup<Property> {
  const [first, ...rest] = groupPath;

  if (first === undefined) {
    return update(group);
  }

  const conditions = group.conditions.map((item, index) =>
    index === first && item.type === 'group' ? updateGroup(item, rest, update) : item
  );
  return { ...group, conditions };
}
