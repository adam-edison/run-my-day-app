import { Pressable, Text } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import type { ButtonProps } from '../button.domain';

export function Button({
  title,
  icon: Icon,
  variant = 'secondary',
  disabled,
  'aria-busy': isBusy,
  'aria-label': label,
  onPress,
}: ButtonProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const buttonStyle = [
    styles.button,
    Icon !== undefined && styles.iconRow,
    styles[variant],
    disabled && styles.disabledButton,
  ];
  const titleStyle = styles[`${variant}Title`];

  return (
    <Pressable
      role="button"
      aria-busy={isBusy}
      aria-label={label}
      disabled={disabled}
      style={buttonStyle}
      onPress={onPress}
    >
      {Icon !== undefined && (
        <Icon
          size={16}
          color={variant === 'primary' ? colors.primaryForeground : colors.foreground}
          strokeWidth={iconStrokeWidth}
          aria-hidden
        />
      )}
      <Text style={titleStyle}>{title}</Text>
    </Pressable>
  );
}

const useStyles = themedStyles((colors, sizes) => ({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: sizes.buttonHeight,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.pill,
  },
  iconRow: { flexDirection: 'row', gap: spacing.sm },
  primary: { backgroundColor: colors.primary },
  secondary: { borderWidth: 1, borderColor: colors.input, backgroundColor: colors.card },
  destructive: { borderWidth: 1, borderColor: colors.destructive, backgroundColor: 'transparent' },
  disabledButton: { opacity: 0.5 },
  primaryTitle: {
    color: colors.primaryForeground,
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.button,
  },
  secondaryTitle: {
    color: colors.foreground,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.button,
  },
  destructiveTitle: {
    color: colors.destructive,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.button,
  },
}));
