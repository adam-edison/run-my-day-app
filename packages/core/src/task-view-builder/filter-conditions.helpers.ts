import { taskViewProperties } from '../task-view/task-view-properties.helpers';
import type {
  TaskViewCondition,
  TaskViewOperand,
  TaskViewOperator,
  TaskViewProperty,
  TaskViewValueKind,
} from '../task-view/task-view.domain';
import type { TaskViewConditionChange } from './task-view-builder.domain';

const emptyListKinds: readonly TaskViewValueKind[] = ['options', 'ids'];

export function toOperators(property: TaskViewProperty): TaskViewOperator[] {
  const { operators } = taskViewProperties[property];
  return operators.map(choice => choice.operator);
}

export function toOptions(property: TaskViewProperty): readonly string[] {
  return taskViewProperties[property].options;
}

export function toValueKind(property: TaskViewProperty, operator: TaskViewOperator) {
  const { operators } = taskViewProperties[property];
  const choice = operators.find(option => option.operator === operator);
  return choice?.valueKind ?? 'none';
}

export function toNewCondition(property: TaskViewProperty): TaskViewCondition {
  const [firstChoice] = taskViewProperties[property].operators;
  const operator = firstChoice?.operator ?? 'isEmpty';
  return toFirstCondition(property, operator);
}

export function toChangedCondition(
  condition: TaskViewCondition,
  change: TaskViewConditionChange
): TaskViewCondition {
  if (change.type === 'property') {
    return toNewCondition(change.property);
  }

  if (change.type === 'value') {
    return { ...condition, value: change.value };
  }

  if (change.type === 'valueCleared') {
    const { value: _value, ...cleared } = condition;
    return cleared;
  }

  return toOperatorChange(condition, change.operator);
}

function toOperatorChange(
  condition: TaskViewCondition,
  nextOperator: TaskViewOperator
): TaskViewCondition {
  const { property, operator } = condition;
  const operators = toOperators(property);

  if (!operators.includes(nextOperator)) {
    return condition;
  }

  const kind = toValueKind(property, operator);
  const nextKind = toValueKind(property, nextOperator);
  return kind === nextKind
    ? { ...condition, operator: nextOperator }
    : toFirstCondition(property, nextOperator);
}

function toFirstCondition(
  property: TaskViewProperty,
  operator: TaskViewOperator
): TaskViewCondition {
  const condition: TaskViewCondition = { type: 'condition', property, operator };
  const valueKind = toValueKind(property, operator);
  const firstValues: Partial<Record<TaskViewValueKind, TaskViewOperand>> = {
    text: '',
    date: { daysFromToday: 0 },
    boolean: true,
  };
  const firstValue = emptyListKinds.includes(valueKind) ? [] : firstValues[valueKind];
  return firstValue === undefined ? condition : { ...condition, value: firstValue };
}
