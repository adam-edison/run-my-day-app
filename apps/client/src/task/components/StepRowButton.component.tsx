import { Pressable, Text } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, iconStrokeWidth, radius } from '../../theme/theme.domain';
import type { StepRowButtonProps } from '../step-list-row.domain';

export function StepRowButton({ label, text, icon: Icon, isPressed, onPress }: StepRowButtonProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <Pressable
      role="button"
      aria-label={label}
      aria-pressed={isPressed}
      hitSlop={{ top: 3, bottom: 3 }}
      style={[styles.button, isPressed && styles.pressedButton]}
      onPress={onPress}
    >
      <Icon size={15} color={colors.focus} strokeWidth={iconStrokeWidth} aria-hidden />
      <Text style={styles.text}>{text}</Text>
    </Pressable>
  );
}

const useStyles = themedStyles(colors => ({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 34,
    paddingHorizontal: 7,
    borderWidth: 1,
    borderColor: 'transparent',
    borderRadius: radius.base,
  },
  pressedButton: { borderColor: colors.input, backgroundColor: colors.repeatDay },
  text: { color: colors.focus, fontFamily: fontFamily.medium, fontSize: 13.5 },
}));
