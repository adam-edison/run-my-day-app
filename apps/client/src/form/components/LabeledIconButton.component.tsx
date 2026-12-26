import { Pressable, Text } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import type { LabeledIconButtonProps } from '../button.domain';

export function LabeledIconButton({
  label,
  shortLabel,
  icon: Icon,
  variant = 'plain',
  disabled,
  isBusy,
  onPress,
}: LabeledIconButtonProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const isPrimary = variant === 'primary';
  const color = isPrimary ? colors.primaryForeground : colors.foreground;

  return (
    <Pressable
      role="button"
      aria-label={label}
      aria-busy={isBusy}
      disabled={disabled || isBusy}
      style={[styles.button, isPrimary && styles.primary, disabled && styles.disabled]}
      onPress={onPress}
    >
      <Icon size={20} color={color} strokeWidth={iconStrokeWidth} aria-hidden />
      <Text aria-hidden style={[styles.label, { color }]}>
        {shortLabel}
      </Text>
    </Pressable>
  );
}

const useStyles = themedStyles(colors => ({
  button: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingVertical: spacing.md,
    borderRadius: radius.base,
  },
  primary: { backgroundColor: colors.primary },
  disabled: { opacity: 0.4 },
  label: { fontFamily: fontFamily.medium, fontSize: fontSize.iconLabel },
}));
