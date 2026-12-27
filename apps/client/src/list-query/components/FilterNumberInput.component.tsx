import { useState } from 'react';

import type { FilterNumberInputProps } from '../list-query.domain';
import { FilterTextInput } from './FilterTextInput.component';

export function FilterNumberInput({
  label,
  placeholder,
  value,
  scale,
  onChange,
}: FilterNumberInputProps) {
  const valueText = value === undefined ? '' : String(value / scale);
  const [text, setText] = useState(valueText);
  const typedNumber = toTypedNumber(text);
  const isTextCurrent =
    typedNumber === undefined ? valueText === '' : typedNumber * scale === value;

  return (
    <FilterTextInput
      label={label}
      value={isTextCurrent ? text : valueText}
      placeholder={placeholder}
      onChangeText={nextText => {
        setText(nextText);
        const number = toTypedNumber(nextText);
        onChange(number === undefined ? undefined : number * scale);
      }}
    />
  );
}

function toTypedNumber(text: string): number | undefined {
  const number = Number(text);
  return text.trim() !== '' && Number.isFinite(number) ? number : undefined;
}
