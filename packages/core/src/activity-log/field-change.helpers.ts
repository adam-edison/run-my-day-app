import type { FieldChange } from './activity-log.domain';

export function toFieldChange<Field extends string, Value>(field: Field, old: Value, value: Value) {
  const isChanged = JSON.stringify(old) !== JSON.stringify(value);
  return isChanged ? ({ [field]: { old, new: value } } as Record<Field, FieldChange<Value>>) : {};
}
