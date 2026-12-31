import { Temporal } from 'temporal-polyfill';

import { compareListValues, listOperators } from './list-operators.helpers';
import type {
  ListCondition,
  ListEngine,
  ListFilterItem,
  ListGroup,
  ListMoment,
  ListOperand,
  ListQuery,
  ListResolvedOperand,
  ListSort,
  ListSortedItem,
  ListSortValuePair,
} from './list-query.domain';

export function toQueriedItems<Item, Moment extends ListMoment, Property extends string>(
  { filter, sorts }: ListQuery<Property>,
  items: Item[],
  engine: ListEngine<Item, Moment, Property>
): Item[] {
  const matchingItems = toMatchingItems(filter, items, engine);
  return toSortedItems(sorts, matchingItems, engine);
}

export function toMatchingItems<Item, Moment extends ListMoment, Property extends string>(
  filter: ListGroup<Property>,
  items: Item[],
  engine: ListEngine<Item, Moment, Property>
): Item[] {
  return items.filter(item => isFilterItemMatch(filter, item, engine));
}

export function toSortedItems<Item, Moment extends ListMoment, Property extends string>(
  sorts: ListSort<Property>[],
  items: Item[],
  engine: ListEngine<Item, Moment, Property>
): Item[] {
  const sortedItems: ListSortedItem<Item>[] = items.map(item => ({
    item,
    values: sorts.map(({ property }) => engine.fields[property].sortValue(item, engine.moment)),
  }));
  sortedItems.sort(
    (first, second) =>
      compareSortedItems(first, second, sorts) || engine.compareTies(first.item, second.item)
  );
  return sortedItems.map(sorted => sorted.item);
}

export function resolveListOperand(
  operand: ListOperand | undefined,
  today: string
): ListResolvedOperand {
  if (typeof operand !== 'object' || !('daysFromToday' in operand)) {
    return operand;
  }

  const date = Temporal.PlainDate.from(today).add({ days: operand.daysFromToday });
  return date.toString();
}

function isFilterItemMatch<Item, Moment extends ListMoment, Property extends string>(
  filterItem: ListFilterItem<Property>,
  item: Item,
  engine: ListEngine<Item, Moment, Property>
): boolean {
  return filterItem.type === 'group'
    ? isGroupMatch(filterItem, item, engine)
    : isConditionMatch(filterItem, item, engine);
}

function isGroupMatch<Item, Moment extends ListMoment, Property extends string>(
  { match, conditions }: ListGroup<Property>,
  item: Item,
  engine: ListEngine<Item, Moment, Property>
): boolean {
  if (conditions.length === 0) {
    return true;
  }

  return match === 'all'
    ? conditions.every(condition => isFilterItemMatch(condition, item, engine))
    : conditions.some(condition => isFilterItemMatch(condition, item, engine));
}

function isConditionMatch<Item, Moment extends ListMoment, Property extends string>(
  { property, operator, value }: ListCondition<Property>,
  item: Item,
  { fields, moment }: ListEngine<Item, Moment, Property>
): boolean {
  const itemValue = fields[property].read(item, moment);
  const operand = resolveListOperand(value, moment.today);
  return listOperators[operator](itemValue, operand);
}

function compareSortedItems<Item>(
  first: ListSortedItem<Item>,
  second: ListSortedItem<Item>,
  sorts: ListSort<string>[]
): number {
  for (const [position, { direction }] of sorts.entries()) {
    const values = {
      first: first.values[position] ?? null,
      second: second.values[position] ?? null,
    };
    const order = compareSortValues(values, direction);

    if (order !== 0) {
      return order;
    }
  }

  return 0;
}

function compareSortValues(
  { first, second }: ListSortValuePair,
  direction: ListSort<string>['direction']
): number {
  if (first === second) {
    return 0;
  }

  if (first === null) {
    return 1;
  }

  if (second === null) {
    return -1;
  }

  const order = compareListValues(first, second);
  return direction === 'ascending' ? order : -order;
}
