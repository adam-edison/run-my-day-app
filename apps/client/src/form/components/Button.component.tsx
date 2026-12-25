import { Pressable, Text } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius } from '../../theme/theme.domain';
import type { ButtonProps } from '../button.domain';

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
    paddingHorizontal: 14,
    borderRadius: radius.base,
  },
  primary: { backgroundColor: colors.primary },
  secondary: { borderWidth: 1, borderColor: colors.input },
  destructive: { borderWidth: 1, borderColor: colors.destructive },
  disabledButton: { opacity: 0.42 },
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
