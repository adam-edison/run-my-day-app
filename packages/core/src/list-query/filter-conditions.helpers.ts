import type {
  ListCondition,
  ListConditionChange,
  ListFieldSet,
  ListOperand,
  ListOperator,
  ListValueKind,
} from './list-query.domain';

const emptyListKinds: readonly ListValueKind[] = ['options', 'ids', 'values'];

export function toListOperators<Property extends string>(
  { fields }: ListFieldSet<Property>,
  property: Property
): ListOperator[] {
  const { operators } = fields[property];
  return operators.map(choice => choice.operator);
}

export function toListValueKind<Property extends string>(
  { fields }: ListFieldSet<Property>,
  property: Property,
  operator: ListOperator
): ListValueKind {
  const { operators } = fields[property];
  const choice = operators.find(option => option.operator === operator);
  return choice?.valueKind ?? 'none';
}

export function toNewListCondition<Property extends string>(
  fieldSet: ListFieldSet<Property>,
  property: Property
): ListCondition<Property> {
  const [firstChoice] = fieldSet.fields[property].operators;
  const operator = firstChoice?.operator ?? 'isEmpty';
  return toFirstCondition(fieldSet, property, operator);
}

export function toChangedListCondition<Property extends string>(
  fieldSet: ListFieldSet<Property>,
  condition: ListCondition<Property>,
  change: ListConditionChange<Property>
): ListCondition<Property> {
  if (change.type === 'property') {
    return toNewListCondition(fieldSet, change.property);
  }

  if (change.type === 'value') {
    return { ...condition, value: change.value };
  }

  if (change.type === 'valueCleared') {
    const { value: _value, ...cleared } = condition;
    return cleared;
  }

  return toOperatorChange(fieldSet, condition, change.operator);
}

function toOperatorChange<Property extends string>(
  fieldSet: ListFieldSet<Property>,
  condition: ListCondition<Property>,
  nextOperator: ListOperator
): ListCondition<Property> {
  const { property, operator } = condition;
  const operators = toListOperators(fieldSet, property);

  if (!operators.includes(nextOperator)) {
    return condition;
  }

  const kind = toListValueKind(fieldSet, property, operator);
  const nextKind = toListValueKind(fieldSet, property, nextOperator);
  return kind === nextKind
    ? { ...condition, operator: nextOperator }
    : toFirstCondition(fieldSet, property, nextOperator);
}

function toFirstCondition<Property extends string>(
  fieldSet: ListFieldSet<Property>,
  property: Property,
  operator: ListOperator
): ListCondition<Property> {
  const condition: ListCondition<Property> = { type: 'condition', property, operator };
  const valueKind = toListValueKind(fieldSet, property, operator);
  const firstValues: Partial<Record<ListValueKind, ListOperand>> = {
    text: '',
    date: { daysFromToday: 0 },
    boolean: true,
    numberRange: {},
  };
  const firstValue = emptyListKinds.includes(valueKind) ? [] : firstValues[valueKind];
  return firstValue === undefined ? condition : { ...condition, value: firstValue };
}
