import { Pressable, Text } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius, spacing } from '../../theme/theme.domain';
import type { ChoiceOptionProps } from '../form.domain';

export function ChoiceOption({ choice, isSelected, isOneLine, onChoose }: ChoiceOptionProps) {
  const styles = useStyles();
  const isDisabled = choice.isDisabled === true;
  const lineLimit = isOneLine === true && !isDisabled ? 1 : undefined;

  return (
    <Pressable
      role="radio"
      aria-checked={isSelected}
      disabled={isDisabled}
      style={[styles.choice, isSelected && styles.selectedChoice]}
      onPress={() => onChoose(choice.value)}
    >
      <Text style={[styles.text, isDisabled && styles.disabledText]} numberOfLines={lineLimit}>
        {choice.label}
      </Text>
    </Pressable>
  );
}

const useStyles = themedStyles(colors => ({
  choice: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.row,
  },
  selectedChoice: { backgroundColor: colors.background },
  text: { color: colors.foreground, fontFamily: fontFamily.regular, fontSize: fontSize.body },
  disabledText: { color: colors.mutedForeground },
}));
