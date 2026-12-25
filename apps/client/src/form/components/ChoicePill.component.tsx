import { Pressable, Text } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius } from '../../theme/theme.domain';
import type { ChoicePillProps } from '../form.domain';

export function ChoicePill({ label, text, isChosen, isDisabled, onPress }: ChoicePillProps) {
  const styles = useStyles();

  return (
    <Pressable
      role="checkbox"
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
    height: 32,
    paddingHorizontal: 11,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.base,
    backgroundColor: colors.card,
  },
  chosenOption: { borderColor: colors.foreground },
  disabledOption: { opacity: 0.5 },
  optionText: { color: colors.foreground, fontFamily: fontFamily.medium, fontSize: fontSize.label },
  chosenText: { fontFamily: fontFamily.semibold },
}));
