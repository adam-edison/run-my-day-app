import { toToggledListValues } from '@run-my-day/core/list-query';
import { useState } from 'react';
import { View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { spacing } from '../../theme/theme.domain';
import type { FilterValueFieldProps } from '../list-query.domain';
import { FilterAddButton } from './FilterAddButton.component';
import { FilterValuePicker } from './FilterValuePicker.component';
import { ToggleChoices } from './ToggleChoices.component';

export function FilterListedValues<Property extends string>({
  condition: { property, value },
  fields: { labels, listValues },
  onChange,
}: FilterValueFieldProps<Property>) {
  const styles = useStyles();
  const [isPicking, setPicking] = useState(false);
  const label = labels[property];
  const chosenValues = Array.isArray(value) ? value : [];
  const choices = chosenValues.map(chosen => ({ value: chosen, label: chosen }));

  return (
    <View style={styles.values}>
      {choices.length > 0 && (
        <ToggleChoices
          label="Chosen values"
          values={chosenValues}
          choices={choices}
          onChange={next => onChange({ type: 'value', value: next })}
        />
      )}
      <FilterAddButton
        label="Add"
        accessibleLabel={`Add ${label}`}
        onPress={() => setPicking(true)}
      />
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
    </View>
  );
}

const useStyles = themedStyles(() => ({
  values: { gap: spacing.xs, maxWidth: '100%' },
}));
