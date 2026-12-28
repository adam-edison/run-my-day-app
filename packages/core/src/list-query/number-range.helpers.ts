import type { ListNumberRange, ListOperand, ListValue } from './list-query.domain';

export function toNumberRange(operand: ListOperand | undefined): ListNumberRange {
  const isRange =
    typeof operand === 'object' && !Array.isArray(operand) && !('daysFromToday' in operand);
  return isRange ? operand : {};
}

export function hasRangeEnd({ lowest, highest }: ListNumberRange): boolean {
  return lowest !== undefined || highest !== undefined;
}

export function isInNumberRange(value: ListValue, operand: ListOperand | undefined): boolean {
  const { lowest = -Infinity, highest = Infinity } = toNumberRange(operand);
  return typeof value === 'number' && value >= lowest && value <= highest;
}
