import type { z } from 'zod';

import type {
  dateOperators,
  emptyOperators,
  numberOperators,
  numberRangeOperators,
  optionListOperators,
  textOperators,
} from './list-field-types.helpers';

export type ListOperator =
  | (typeof textOperators)[number]
  | (typeof optionListOperators)[number]
  | (typeof emptyOperators)[number]
  | (typeof dateOperators)[number]
  | (typeof numberOperators)[number]
  | (typeof numberRangeOperators)[number];

export type ListGroupMatch = 'all' | 'any';

export interface ListNumberRange {
  lowest?: number | undefined;
  highest?: number | undefined;
}

export type ListOperand =
  string | number | boolean | string[] | { daysFromToday: number } | ListNumberRange;

export type ListResolvedOperand =
  string | number | boolean | string[] | ListNumberRange | undefined;

export type ListSingleValue = string | number | boolean | null;

export type ListValue = ListSingleValue | string[];

export type ListValueKind =
  | 'none'
  | 'text'
  | 'number'
  | 'numberRange'
  | 'date'
  | 'option'
  | 'options'
  | 'boolean'
  | 'ids'
  | 'values';

export interface ListCondition<Property extends string> {
  type: 'condition';
  property: Property;
  operator: ListOperator;
  value?: ListOperand;
}

export interface ListGroup<Property extends string> {
  type: 'group';
  match: ListGroupMatch;
  conditions: ListFilterItem<Property>[];
}

export type ListFilterItem<Property extends string> = ListCondition<Property> | ListGroup<Property>;

export interface ListSort<Property extends string> {
  property: Property;
  direction: 'ascending' | 'descending';
}

export interface ListQuery<Property extends string> {
  filter: ListGroup<Property>;
  sorts: ListSort<Property>[];
}

export interface ListOperatorChoice {
  operator: ListOperator;
  valueKind: ListValueKind;
}

export interface ListFieldChoices {
  operators: ListOperatorChoice[];
  options: readonly string[];
}

export type ListRead<Item, Moment, Value = ListSingleValue> = (item: Item, moment: Moment) => Value;

export interface ListFieldDefinition<Item, Moment> extends ListFieldChoices {
  operationSchema: z.ZodType;
  read: ListRead<Item, Moment, ListValue>;
  sortValue: ListRead<Item, Moment>;
}

export interface ListFieldSet<Property extends string> {
  fields: Record<Property, ListFieldChoices>;
  firstProperty: Property;
}

export interface ListMoment {
  today: string;
}

export interface ListEngine<Item, Moment extends ListMoment, Property extends string> {
  fields: Record<Property, ListFieldDefinition<Item, Moment>>;
  moment: Moment;
  compareTies: (first: Item, second: Item) => number;
}

export interface ListSortedItem<Item> {
  item: Item;
  values: ListSingleValue[];
}

export interface ListSortValuePair {
  first: ListSingleValue;
  second: ListSingleValue;
}

export interface ListTextPair {
  text: string;
  part: string;
}

export type ListOperatorTest = (value: ListValue, operand: ListResolvedOperand) => boolean;

export interface ListFilterPlace {
  groupPath: number[];
  index: number;
}

export type ListConditionChange<Property extends string> =
  | { type: 'property'; property: Property }
  | { type: 'operator'; operator: ListOperator }
  | { type: 'value'; value: ListOperand }
  | { type: 'valueCleared' };

export interface ListConditionEdit<Property extends string> {
  type: 'conditionChanged';
  place: ListFilterPlace;
  change: ListConditionChange<Property>;
}

export type ListFilterEdit<Property extends string> =
  | { type: 'conditionAdded'; groupPath: number[] }
  | { type: 'groupAdded'; groupPath: number[] }
  | { type: 'itemRemoved'; place: ListFilterPlace }
  | { type: 'matchChanged'; groupPath: number[]; match: ListGroupMatch }
  | ListConditionEdit<Property>
  | { type: 'cleared' };

export type ListSortEdit<Property extends string> =
  | { type: 'sortAdded'; property: Property }
  | { type: 'sortChanged'; index: number; sort: ListSort<Property> }
  | { type: 'sortRemoved'; index: number };
