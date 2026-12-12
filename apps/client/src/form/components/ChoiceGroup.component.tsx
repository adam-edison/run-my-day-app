import { StyleSheet, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import type { ChoiceGroupProps } from '../form.domain';
import { ChoicePill } from './ChoicePill.component';

export function ChoiceGroup<Value extends string>({
  label,
  options,
  chosen,
  canEdit,
  onChoose,
}: ChoiceGroupProps<Value>) {
  return (
    <View style={styles.section}>
      <ThemedText variant="label">{label}</ThemedText>
      <View role="radiogroup" aria-label={label} style={styles.options}>
        {options.map(option => (
          <ChoicePill
            key={option.value}
            role="radio"
            label={option.label}
            text={option.label}
            isChosen={option.value === chosen}
            isDisabled={!canEdit || option.isDisabled}
            onPress={() => onChoose(option.value)}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
