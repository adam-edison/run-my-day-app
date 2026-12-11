import { Pressable, Text, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius, spacing } from '../../theme/theme.domain';
import type { ChoiceGroupProps } from '../form.domain';

export function ChoiceGroup<Value extends string>({
  label,
  options,
  chosen,
  canEdit,
  onChoose,
}: ChoiceGroupProps<Value>) {
  const styles = useStyles();

  return (
    <View style={styles.section}>
      <ThemedText variant="label">{label}</ThemedText>
      <View role="radiogroup" aria-label={label} style={styles.options}>
        {options.map(option => {
          const isChosen = option.value === chosen;
          const isDisabled = !canEdit || option.isDisabled;

          return (
            <Pressable
              key={option.value}
              role="radio"
              aria-label={option.label}
              aria-checked={isChosen}
              disabled={isDisabled}
              style={[
                styles.option,
                isChosen && styles.chosenOption,
                isDisabled && !isChosen && styles.disabledOption,
              ]}
              onPress={() => onChoose(option.value)}
            >
              <Text style={[styles.optionText, isChosen && styles.chosenText]}>{option.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  section: { gap: spacing.sm },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  option: {
    justifyContent: 'center',
    height: 36,
    paddingHorizontal: spacing.lg,
    borderWidth: 1,
    borderColor: colors.input,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
  },
  chosenOption: { borderColor: colors.primary, backgroundColor: colors.primary },
  disabledOption: { opacity: 0.5 },
  optionText: { color: colors.foreground, fontFamily: fontFamily.medium, fontSize: fontSize.label },
  chosenText: { color: colors.primaryForeground },
}));
