import type {
  ListOperator,
  ListOperatorTest,
  ListResolvedOperand,
  ListSingleValue,
  ListTextPair,
  ListValue,
} from './list-query.domain';
import { isInNumberRange } from './number-range.helpers';

const textOrder = new Intl.Collator();

export const listOperators: Record<ListOperator, ListOperatorTest> = {
  is: isSameValue,
  isNot: (value, operand) => !isSameValue(value, operand),
  contains: (value, operand) => {
    const { text, part } = toTextPair(value, operand);
    return text.includes(part);
  },
  doesNotContain: (value, operand) => {
    const { text, part } = toTextPair(value, operand);
    return !text.includes(part);
  },
  startsWith: (value, operand) => {
    const { text, part } = toTextPair(value, operand);
    return text.startsWith(part);
  },
  endsWith: (value, operand) => {
    const { text, part } = toTextPair(value, operand);
    return text.endsWith(part);
  },
  isAnyOf: isInList,
  isNoneOf: (value, operand) => !isInList(value, operand),
  isEmpty: isEmptyValue,
  isNotEmpty: value => !isEmptyValue(value),
  isBefore: (value, operand) => compareOrdered(value, operand) < 0,
  isAfter: (value, operand) => compareOrdered(value, operand) > 0,
  isOnOrBefore: (value, operand) => compareOrdered(value, operand) <= 0,
  isOnOrAfter: (value, operand) => compareOrdered(value, operand) >= 0,
  greaterThan: (value, operand) => compareOrdered(value, operand) > 0,
  lessThan: (value, operand) => compareOrdered(value, operand) < 0,
  greaterThanOrEqualTo: (value, operand) => compareOrdered(value, operand) >= 0,
  lessThanOrEqualTo: (value, operand) => compareOrdered(value, operand) <= 0,
  isBetween: isInNumberRange,
};

export function hasListValue(values: string[], value: string): boolean {
  const key = toListValueKey(value);
  return values.some(item => toListValueKey(item) === key);
}

export function toListValueKey(value: string): string {
  return value.normalize('NFC').toLocaleLowerCase();
}

export function compareListValues(
  first: Exclude<ListSingleValue, null>,
  second: Exclude<ListSingleValue, null>
): number {
  if (typeof first === 'string' && typeof second === 'string') {
    return textOrder.compare(first, second);
  }

  return Number(first) - Number(second);
}

function isEmptyValue(value: ListValue): boolean {
  return value === null || (Array.isArray(value) && value.length === 0);
}

function isSameValue(value: ListValue, operand: ListResolvedOperand): boolean {
  if (typeof value === 'string' && typeof operand === 'string') {
    return toText(value) === toText(operand);
  }

  return value === operand;
}

function isInList(value: ListValue, operand: ListResolvedOperand): boolean {
  const values = Array.isArray(value) ? value : [value];
  return (
    Array.isArray(operand) &&
    values.some(item => typeof item === 'string' && hasListValue(operand, item))
  );
}

function compareOrdered(value: ListValue, operand: ListResolvedOperand): number {
  const isText = typeof value === 'string' && typeof operand === 'string';
  const isNumber = typeof value === 'number' && typeof operand === 'number';
  return isText || isNumber ? compareListValues(value, operand) : Number.NaN;
}

function toTextPair(value: ListValue, operand: ListResolvedOperand): ListTextPair {
  const text = toText(value);
  const part = toText(operand);
  return { text, part };
}

function toText(value: ListValue | ListResolvedOperand): string {
  return typeof value === 'string' ? value.toLocaleLowerCase() : '';
}
