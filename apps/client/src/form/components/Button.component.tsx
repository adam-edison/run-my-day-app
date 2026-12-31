import { Pressable, Text } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import type { ButtonProps } from '../button.domain';
import { toPressStartProps } from '../press-start.helpers';

export function Button({
  title,
  variant = 'secondary',
  icon: Icon,
  size = 'normal',
  disabled,
  'aria-busy': isBusy,
  'aria-label': label,
  onPressStart,
  onPress,
}: ButtonProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const isLarge = size === 'large';
  const buttonStyle = [
    styles.button,
    styles[variant],
    styles[`${size}Button`],
    disabled && styles.disabledButton,
  ];
  const titleStyle = [styles[`${variant}Title`], styles[`${size}Title`]];
  const iconColors = {
    primary: colors.primaryForeground,
    secondary: colors.foreground,
    destructive: colors.destructive,
  };

  return (
    <Pressable
      role="button"
      aria-busy={isBusy}
      aria-label={label}
      disabled={disabled}
      style={buttonStyle}
      {...toPressStartProps(onPressStart)}
      onPress={onPress}
    >
      {Icon !== undefined && (
        <Icon
          size={isLarge ? 20 : 17}
          color={iconColors[variant]}
          strokeWidth={isLarge ? 2.25 : iconStrokeWidth}
          aria-hidden
        />
      )}
      <Text style={titleStyle}>{title}</Text>
    </Pressable>
  );
}

const useStyles = themedStyles((colors, sizes) => ({
  button: {
    flexDirection: 'row',
    gap: 5,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: sizes.buttonHeight,
    paddingHorizontal: 14,
    borderRadius: radius.base,
  },
  primary: { backgroundColor: colors.primary },
  secondary: { borderWidth: 1, borderColor: colors.input },
  destructive: { borderWidth: 1, borderColor: colors.destructive },
  smallButton: { minHeight: 30, paddingHorizontal: 10 },
  normalButton: {},
  largeButton: { minHeight: 52, gap: spacing.sm },
  wideButton: { paddingHorizontal: 24 },
  smallTitle: { fontSize: 13 },
  normalTitle: {},
  wideTitle: { fontSize: fontSize.label },
  largeTitle: { fontSize: fontSize.cardTitle },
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
