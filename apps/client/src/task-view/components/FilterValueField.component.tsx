import type { TaskViewOperand } from '@run-my-day/core/task-view';
import { toValueKind } from '@run-my-day/core/task-view-builder';
import { useState } from 'react';

import type { FilterValueFieldProps } from '../task-view.domain';
import { FILTER_DATE_CHOICES, FILTER_YES_NO_CHOICES, toOptionChoices } from '../task-view.messages';
import { ChoiceMenuButton } from './ChoiceMenuButton.component';
import { FilterTaskValue } from './FilterTaskValue.component';
import { FilterTextInput } from './FilterTextInput.component';
import { ToggleChoices } from './ToggleChoices.component';

const SECONDS_PER_MINUTE = 60;

export function FilterValueField(props: FilterValueFieldProps) {
  const { property, operator } = props.condition;
  const valueKind = toValueKind(property, operator);
  const fields = {
    none: () => null,
    text: () => <TextValue {...props} />,
    number: () => <NumberValue {...props} />,
    date: () => <DateValue {...props} />,
    option: () => <OptionValue {...props} />,
    options: () => <OptionsValue {...props} />,
    boolean: () => <YesNoValue {...props} />,
    ids: () => <FilterTaskValue {...props} />,
  };
  return fields[valueKind]();
}

function TextValue({ condition, onChange }: FilterValueFieldProps) {
  return (
    <FilterTextInput
      label="Value"
      value={typeof condition.value === 'string' ? condition.value : ''}
      onChangeText={value => onChange({ type: 'value', value })}
    />
  );
}

function NumberValue({ condition, onChange }: FilterValueFieldProps) {
  const scale = condition.property === 'estimate' ? SECONDS_PER_MINUTE : 1;
  const valueText = typeof condition.value === 'number' ? String(condition.value / scale) : '';
  const [text, setText] = useState(valueText);
  const typedNumber = toTypedNumber(text);
  const isTextCurrent =
    typedNumber === undefined ? valueText === '' : typedNumber * scale === condition.value;

  return (
    <FilterTextInput
      label={condition.property === 'estimate' ? 'Minutes' : 'Value'}
      value={isTextCurrent ? text : valueText}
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

function DateValue({ condition, onChange }: FilterValueFieldProps) {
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

function OptionValue({ condition, onChange }: FilterValueFieldProps) {
  const choices = toOptionChoices(condition.property);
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

function OptionsValue({ condition, onChange }: FilterValueFieldProps) {
  const choices = toOptionChoices(condition.property);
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

function YesNoValue({ condition, onChange }: FilterValueFieldProps) {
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

function toDaysChoice(value: TaskViewOperand | undefined): string {
  const isRelative = typeof value === 'object' && !Array.isArray(value);
  return isRelative ? String(value.daysFromToday) : '0';
}

function toDateValue(choice: string): TaskViewOperand {
  return choice === 'exact' ? '' : { daysFromToday: Number(choice) };
}
