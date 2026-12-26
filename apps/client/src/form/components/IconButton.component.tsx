import { Platform, Pressable, Text } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import {
  fontFamily,
  fontSize,
  iconStrokeWidth,
  radius,
  spacing,
  type ThemeColors,
} from '../../theme/theme.domain';
import type { IconButtonProps } from '../button.domain';

export function IconButton({
  ref,
  label,
  icon: Icon,
  caption,
  disabled,
  isSkippedByTab = false,
  menuState,
  isPressed,
  isInBar = false,
  tone = isInBar ? 'plain' : 'muted',
  onPressStart,
  onPress,
}: IconButtonProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const hasCaption = caption !== undefined;

  return (
    <Pressable
      ref={ref}
      role="button"
      aria-label={label}
      {...toMenuProps(menuState)}
      aria-pressed={isPressed}
      tabIndex={isSkippedByTab ? -1 : 0}
      disabled={disabled}
      style={[
        hasCaption ? styles.captionedButton : styles.button,
        ...toLookStyles(styles, { isInBar, isPressed, disabled }),
      ]}
      {...toPressStartProps(onPressStart)}
      onPress={onPress}
    >
      <Icon
        size={isInBar ? 19 : 18}
        color={toIconColor(colors, tone, isPressed)}
        strokeWidth={iconStrokeWidth}
        aria-hidden
      />
      {hasCaption && <Text style={styles.caption}>{caption}</Text>}
    </Pressable>
  );
}

function toPressStartProps(onPressStart: IconButtonProps['onPressStart']) {
  return Platform.OS === 'web' ? { onPointerDown: onPressStart } : { onPressIn: onPressStart };
}

function toMenuProps(menuState: IconButtonProps['menuState']) {
  return menuState === undefined
    ? {}
    : ({ 'aria-haspopup': 'menu', 'aria-expanded': menuState === 'open' } as const);
}

function toLookStyles(
  styles: ReturnType<typeof useStyles>,
  { isInBar, isPressed, disabled }: Pick<IconButtonProps, 'isInBar' | 'isPressed' | 'disabled'>
) {
  return [
    isInBar && styles.barButton,
    isPressed && styles.pressedButton,
    disabled && styles.disabledButton,
  ];
}

function toIconColor(
  colors: ThemeColors,
  tone: NonNullable<IconButtonProps['tone']>,
  isPressed: boolean | undefined
): string {
  const toneColors = {
    plain: colors.foreground,
    muted: colors.mutedForeground,
    destructive: colors.destructive,
    focus: colors.focus,
  };
  return isPressed ? colors.foreground : toneColors[tone];
}

const useStyles = themedStyles(colors => ({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 32,
    height: 32,
    borderRadius: radius.base,
  },
  captionedButton: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.xs,
    borderRadius: radius.base,
  },
  barButton: { width: 42, height: 44 },
  pressedButton: { backgroundColor: colors.stripe },
  disabledButton: { opacity: 0.42 },
  caption: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.caption,
    textAlign: 'center',
  },
}));
