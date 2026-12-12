import { Pressable, Text } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius, spacing } from '../../theme/theme.domain';
import type { ChoicePillProps } from '../form.domain';

export function ChoicePill({ role, label, text, isChosen, isDisabled, onPress }: ChoicePillProps) {
  const styles = useStyles();

  return (
    <Pressable
      role={role}
      aria-label={label}
      aria-checked={isChosen}
      disabled={isDisabled}
      style={[
        styles.option,
        isChosen && styles.chosenOption,
        isDisabled && !isChosen && styles.disabledOption,
      ]}
      onPress={onPress}
    >
      <Text style={[styles.optionText, isChosen && styles.chosenText]}>{text}</Text>
    </Pressable>
  );
}

const useStyles = themedStyles(colors => ({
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
