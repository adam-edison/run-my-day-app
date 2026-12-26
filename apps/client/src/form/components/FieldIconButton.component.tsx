import { Pressable } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { iconStrokeWidth } from '../../theme/theme.domain';
import type { FieldIconButtonProps } from '../button.domain';

export function FieldIconButton({
  label,
  icon: Icon,
  isDisabled = false,
  isSkippedByTab = false,
  onPress,
}: FieldIconButtonProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <Pressable
      role="button"
      aria-label={label}
      disabled={isDisabled}
      tabIndex={isSkippedByTab ? -1 : 0}
      style={[styles.button, isDisabled && styles.disabled]}
      onPress={onPress}
    >
      <Icon size={16} color={colors.foreground} strokeWidth={iconStrokeWidth} aria-hidden />
    </Pressable>
  );
}

const useStyles = themedStyles((_colors, sizes) => ({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 38,
    height: sizes.inputHeight - 2,
    marginRight: -3,
  },
  disabled: { opacity: 0.42 },
}));
