import { Pressable, Text } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius, spacing } from '../../theme/theme.domain';
import type { ButtonProps } from '../form.domain';

export function Button({
  title,
  variant = 'secondary',
  disabled,
  'aria-busy': isBusy,
  'aria-label': label,
  onPress,
}: ButtonProps) {
  const styles = useStyles();
  const buttonStyle = [styles.button, styles[variant], disabled && styles.disabledButton];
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
