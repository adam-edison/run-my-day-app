import { Pressable } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { iconStrokeWidth, radius } from '../../theme/theme.domain';
import type { IconButtonProps } from '../form.domain';

export function IconButton({
  label,
  icon: Icon,
  disabled,
  isSkippedByTab = false,
  onPress,
}: IconButtonProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <Pressable
      role="button"
      aria-label={label}
      tabIndex={isSkippedByTab ? -1 : 0}
      disabled={disabled}
      style={[styles.button, disabled && styles.disabledButton]}
      onPress={onPress}
    >
      <Icon size={18} color={colors.mutedForeground} strokeWidth={iconStrokeWidth} aria-hidden />
    </Pressable>
  );
}

const useStyles = themedStyles(() => ({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 32,
    height: 32,
    borderRadius: radius.pill,
  },
  disabledButton: { opacity: 0.4 },
}));
