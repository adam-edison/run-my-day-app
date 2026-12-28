import { toToggledListValues } from '@run-my-day/core/list-query';
import { useState } from 'react';

import type { FilterValueFieldProps } from '../list-query.domain';
import { FilterChosenValues } from './FilterChosenValues.component';
import { FilterValuePicker } from './FilterValuePicker.component';

export function FilterListedValues<Property extends string>({
  condition: { property, value },
  fields: { labels, listValues },
  onChange,
}: FilterValueFieldProps<Property>) {
  const [isPicking, setPicking] = useState(false);
  const label = labels[property];
  const chosenValues = Array.isArray(value) ? value : [];
  const choices = chosenValues.map(chosen => ({ value: chosen, label: chosen }));

  return (
    <FilterChosenValues
      label={label}
      values={chosenValues}
      choices={choices}
      onChange={onChange}
      onAdd={() => setPicking(true)}
    >
      {isPicking && (
        <FilterValuePicker
          title={label}
          values={listValues?.(property) ?? []}
          chosenValues={chosenValues}
          onToggle={toggled =>
            onChange({ type: 'value', value: toToggledListValues(chosenValues, toggled) })
          }
          onClose={() => setPicking(false)}
        />
      )}
    </FilterChosenValues>
  );
}
