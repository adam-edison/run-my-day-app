import type {
  TaskViewOperator,
  TaskViewOperatorTest,
  TaskViewResolvedOperand,
  TaskViewTextPair,
  TaskViewValue,
} from './task-view.domain';

export const taskViewOperators: Record<TaskViewOperator, TaskViewOperatorTest> = {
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
  isEmpty: value => value === null,
  isNotEmpty: value => value !== null,
  isBefore: (value, operand) => compareOrdered(value, operand) < 0,
  isAfter: (value, operand) => compareOrdered(value, operand) > 0,
  isOnOrBefore: (value, operand) => compareOrdered(value, operand) <= 0,
  isOnOrAfter: (value, operand) => compareOrdered(value, operand) >= 0,
  greaterThan: (value, operand) => compareOrdered(value, operand) > 0,
  lessThan: (value, operand) => compareOrdered(value, operand) < 0,
  greaterThanOrEqualTo: (value, operand) => compareOrdered(value, operand) >= 0,
  lessThanOrEqualTo: (value, operand) => compareOrdered(value, operand) <= 0,
};

export function compareTaskViewValues(
  first: Exclude<TaskViewValue, null>,
  second: Exclude<TaskViewValue, null>
): number {
  if (typeof first === 'string' && typeof second === 'string') {
    return first.localeCompare(second);
  }

  return Number(first) - Number(second);
}

function isSameValue(value: TaskViewValue, operand: TaskViewResolvedOperand): boolean {
  if (typeof value === 'string' && typeof operand === 'string') {
    return toText(value) === toText(operand);
  }

  return value === operand;
}

function isInList(value: TaskViewValue, operand: TaskViewResolvedOperand): boolean {
  return Array.isArray(operand) && typeof value === 'string' && operand.includes(value);
}

function compareOrdered(value: TaskViewValue, operand: TaskViewResolvedOperand): number {
  const isSameKind =
    typeof value === typeof operand && (typeof value === 'string' || typeof value === 'number');
  return isSameKind && value !== null && !Array.isArray(operand) && operand !== undefined
    ? compareTaskViewValues(value, operand)
    : Number.NaN;
}

function toTextPair(value: TaskViewValue, operand: TaskViewResolvedOperand): TaskViewTextPair {
  const text = toText(value);
  const part = toText(operand);
  return { text, part };
}

function toText(value: TaskViewValue | TaskViewResolvedOperand): string {
  return typeof value === 'string' ? value.toLocaleLowerCase() : '';
}
