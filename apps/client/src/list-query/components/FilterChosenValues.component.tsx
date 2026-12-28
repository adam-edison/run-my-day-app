import { View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { spacing } from '../../theme/theme.domain';
import type { FilterChosenValuesProps } from '../list-query.domain';
import { FilterAddButton } from './FilterAddButton.component';
import { ToggleChoices } from './ToggleChoices.component';

export function FilterChosenValues({
  label,
  values,
  choices,
  onChange,
  onAdd,
  children,
}: FilterChosenValuesProps) {
  const styles = useStyles();

  return (
    <View style={styles.values}>
      {choices.length > 0 && (
        <ToggleChoices
          label="Chosen values"
          values={values}
          choices={choices}
          onChange={next => onChange({ type: 'value', value: next })}
        />
      )}
      <FilterAddButton label="Add" accessibleLabel={`Add ${label}`} onPress={onAdd} />
      {children}
    </View>
  );
}

const useStyles = themedStyles(() => ({
  values: { gap: spacing.xs, maxWidth: '100%' },
}));
