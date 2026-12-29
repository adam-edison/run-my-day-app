import type { ListGroupMatch, ListOperator, ListSort } from '@run-my-day/core/list-query';

import type { FilterChoice, FilterFields } from './list-query.domain';

const SECONDS_PER_MINUTE = 60;

const FILTER_OPERATOR_LABELS: Record<ListOperator, string> = {
  contains: 'contains',
  doesNotContain: 'does not contain',
  is: 'is',
  isNot: 'is not',
  startsWith: 'starts with',
  endsWith: 'ends with',
  isAnyOf: 'is any of',
  isNoneOf: 'is none of',
  isEmpty: 'is empty',
  isNotEmpty: 'is not empty',
  isBefore: 'is before',
  isAfter: 'is after',
  isOnOrBefore: 'is on or before',
  isOnOrAfter: 'is on or after',
  greaterThan: 'more than',
  lessThan: 'less than',
  greaterThanOrEqualTo: 'at least',
  lessThanOrEqualTo: 'at most',
  isBetween: 'is between',
};

export const FILTER_MATCH_CHOICES: readonly FilterChoice<ListGroupMatch>[] = [
  { value: 'all', label: 'And' },
  { value: 'any', label: 'Or' },
];

export const FILTER_YES_NO_CHOICES: readonly FilterChoice<'true' | 'false'>[] = [
  { value: 'true', label: 'Yes' },
  { value: 'false', label: 'No' },
];

export const FILTER_DATE_CHOICES: readonly FilterChoice<string>[] = [
  { value: '0', label: 'Today' },
  { value: '1', label: 'Tomorrow' },
  { value: '-1', label: 'Yesterday' },
  { value: '7', label: 'In 1 week', spokenLabel: 'One week from today' },
  { value: '-7', label: '1 week ago', spokenLabel: 'One week ago' },
  { value: 'exact', label: 'Exact date' },
];

const DATE_OPERATOR_LABELS: Partial<Record<ListOperator, string>> = {
  is: 'on',
  isBefore: 'before',
  isAfter: 'after',
  isOnOrBefore: 'by',
  isOnOrAfter: 'since',
};

const DATE_SPOKEN_OPERATOR_LABELS: Partial<Record<ListOperator, string>> = {
  is: 'is on',
};

export function toOperatorChoice(
  operator: ListOperator,
  isDateValue: boolean
): FilterChoice<ListOperator> {
  const spokenLabel = FILTER_OPERATOR_LABELS[operator];
  const dateLabel = isDateValue ? DATE_OPERATOR_LABELS[operator] : undefined;
  return dateLabel === undefined
    ? { value: operator, label: spokenLabel }
    : {
        value: operator,
        label: dateLabel,
        spokenLabel: DATE_SPOKEN_OPERATOR_LABELS[operator] ?? spokenLabel,
      };
}

export const SORT_DIRECTION_CHOICES: readonly FilterChoice<ListSort<string>['direction']>[] = [
  { value: 'ascending', label: 'Ascending' },
  { value: 'descending', label: 'Descending' },
];

export function toOptionChoices<Property extends string>(
  { fieldSet, optionLabels }: FilterFields<Property>,
  property: Property
): FilterChoice<string>[] {
  const { options } = fieldSet.fields[property];
  return options.map(option => ({ value: option, label: optionLabels[option] ?? option }));
}

export function toNumberScale<Property extends string>(
  { minuteFields }: FilterFields<Property>,
  property: Property
): number {
  return minuteFields.includes(property) ? SECONDS_PER_MINUTE : 1;
}

export function toFilterCountText(count: number): string {
  return count === 1 ? '1 filter' : `${count} filters`;
}

export function toSortCountText(count: number): string {
  return count === 1 ? '1 sort' : `${count} sorts`;
}

export function toFilterCountLabel(count: number): string {
  return count === 0 ? 'Filter' : `Filter, ${toFilterCountText(count)}`;
}

export function toSortCountLabel(count: number): string {
  return count === 0 ? 'Sort' : `Sort, ${toSortCountText(count)}`;
}
