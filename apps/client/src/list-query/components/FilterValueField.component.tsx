import { type ListOperand, toListValueKind } from '@run-my-day/core/list-query';
import { useState } from 'react';

import type { FilterValueFieldProps } from '../list-query.domain';
import {
  FILTER_DATE_CHOICES,
  FILTER_YES_NO_CHOICES,
  toNumberScale,
  toOptionChoices,
} from '../list-query.messages';
import { ChoiceMenuButton } from './ChoiceMenuButton.component';
import { FilterListedValues } from './FilterListedValues.component';
import { FilterTextInput } from './FilterTextInput.component';
import { ToggleChoices } from './ToggleChoices.component';

export function FilterValueField<Property extends string>(props: FilterValueFieldProps<Property>) {
  const { property, operator } = props.condition;
  const valueKind = toListValueKind(props.fields.fieldSet, property, operator);
  const fields = {
    none: () => null,
    text: () => <TextValue {...props} />,
    number: () => <NumberValue {...props} />,
    date: () => <DateValue {...props} />,
    option: () => <OptionValue {...props} />,
    options: () => <OptionsValue {...props} />,
    boolean: () => <YesNoValue {...props} />,
    ids: () => props.fields.renderIds?.(props) ?? null,
    values: () => <FilterListedValues {...props} />,
  };
  return fields[valueKind]();
}

function TextValue<Property extends string>({
  condition,
  onChange,
}: FilterValueFieldProps<Property>) {
  return (
    <FilterTextInput
      label="Value"
      value={typeof condition.value === 'string' ? condition.value : ''}
      onChangeText={value => onChange({ type: 'value', value })}
    />
  );
}

function NumberValue<Property extends string>({
  condition,
  fields,
  onChange,
}: FilterValueFieldProps<Property>) {
  const scale = toNumberScale(fields, condition.property);
  const isMinutes = scale !== 1;
  const valueText = typeof condition.value === 'number' ? String(condition.value / scale) : '';
  const [text, setText] = useState(valueText);
  const typedNumber = toTypedNumber(text);
  const isTextCurrent =
    typedNumber === undefined ? valueText === '' : typedNumber * scale === condition.value;

  return (
    <FilterTextInput
      label={isMinutes ? 'Minutes' : 'Value'}
      value={isTextCurrent ? text : valueText}
      placeholder={isMinutes ? 'Minutes' : undefined}
      onChangeText={nextText => {
        setText(nextText);
        const number = toTypedNumber(nextText);
        onChange(
          number === undefined ? { type: 'valueCleared' } : { type: 'value', value: number * scale }
        );
      }}
    />
  );
}

function DateValue<Property extends string>({
  condition,
  onChange,
}: FilterValueFieldProps<Property>) {
  const { value } = condition;
  const isExact = typeof value === 'string';
  const choice = isExact ? 'exact' : toDaysChoice(value);

  return (
    <>
      <ChoiceMenuButton
        label="Date"
        value={choice}
        choices={FILTER_DATE_CHOICES}
        onChoose={next => onChange({ type: 'value', value: toDateValue(next) })}
      />
      {isExact && (
        <FilterTextInput
          label="Exact date"
          value={value}
          placeholder="YYYY-MM-DD"
          onChangeText={date => onChange({ type: 'value', value: date })}
        />
      )}
    </>
  );
}

function OptionValue<Property extends string>({
  condition,
  fields,
  onChange,
}: FilterValueFieldProps<Property>) {
  const choices = toOptionChoices(fields, condition.property);
  const value = typeof condition.value === 'string' ? condition.value : '';
  return (
    <ChoiceMenuButton
      label="Value"
      value={value}
      choices={choices}
      onChoose={next => onChange({ type: 'value', value: next })}
    />
  );
}

function OptionsValue<Property extends string>({
  condition,
  fields,
  onChange,
}: FilterValueFieldProps<Property>) {
  const choices = toOptionChoices(fields, condition.property);
  const values = Array.isArray(condition.value) ? condition.value : [];
  return (
    <ToggleChoices
      label="Values"
      values={values}
      choices={choices}
      onChange={next => onChange({ type: 'value', value: next })}
    />
  );
}

function YesNoValue<Property extends string>({
  condition,
  onChange,
}: FilterValueFieldProps<Property>) {
  return (
    <ChoiceMenuButton
      label="Value"
      value={condition.value === false ? 'false' : 'true'}
      choices={FILTER_YES_NO_CHOICES}
      onChoose={next => onChange({ type: 'value', value: next === 'true' })}
    />
  );
}

function toTypedNumber(text: string): number | undefined {
  const number = Number(text);
  return text.trim() !== '' && Number.isFinite(number) ? number : undefined;
}

function toDaysChoice(value: ListOperand | undefined): string {
  const isRelative = typeof value === 'object' && !Array.isArray(value);
  return isRelative ? String(value.daysFromToday) : '0';
}

function toDateValue(choice: string): ListOperand {
  return choice === 'exact' ? '' : { daysFromToday: Number(choice) };
}
