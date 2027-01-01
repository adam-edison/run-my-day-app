import { Pressable, Text } from 'react-native';

import { ChosenMark } from '../../layout/components/ChosenMark.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize } from '../../theme/theme.domain';
import type { ChoiceOptionProps } from '../form.domain';

export function ChoiceOption({
  choice,
  isSelected,
  isOneLine,
  optionRef,
  onChoose,
}: ChoiceOptionProps) {
  const styles = useStyles();
  const isDisabled = choice.isDisabled === true;
  const lineLimit = isOneLine === true && !isDisabled ? 1 : undefined;

  return (
    <Pressable
      ref={optionRef}
      role="radio"
      aria-checked={isSelected}
      disabled={isDisabled}
      style={[styles.choice, isSelected && styles.selectedChoice]}
      onPress={() => onChoose(choice.value)}
    >
      <Text
        style={[styles.text, isSelected && styles.selectedText, isDisabled && styles.disabledText]}
        numberOfLines={lineLimit}
      >
        {choice.label}
      </Text>
      <ChosenMark isShown={isSelected} />
    </Pressable>
  );
}

const useStyles = themedStyles(colors => ({
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 40,
    paddingHorizontal: 13,
    paddingVertical: 5,
  },
  selectedChoice: { backgroundColor: colors.stripe },
  text: {
    flex: 1,
    minWidth: 0,
    color: colors.foreground,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.body,
  },
  selectedText: { fontFamily: fontFamily.semibold },
  disabledText: { color: colors.mutedForeground },
}));
