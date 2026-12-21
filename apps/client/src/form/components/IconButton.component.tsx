import { Pressable, Text } from 'react-native';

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
import type { IconButtonProps } from '../form.domain';

export function IconButton({
  ref,
  label,
  icon: Icon,
  caption,
  disabled,
  isSkippedByTab = false,
  menuState,
  isPressed,
  tone = 'muted',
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
      aria-haspopup={menuState === undefined ? undefined : 'menu'}
      aria-expanded={menuState === undefined ? undefined : menuState === 'open'}
      aria-pressed={isPressed}
      tabIndex={isSkippedByTab ? -1 : 0}
      disabled={disabled}
      style={[
        hasCaption ? styles.captionedButton : styles.button,
        isPressed && styles.pressedButton,
        disabled && styles.disabledButton,
      ]}
      onPress={onPress}
    >
      <Icon
        size={18}
        color={toIconColor(colors, tone, isPressed)}
        strokeWidth={iconStrokeWidth}
        aria-hidden
      />
      {hasCaption && <Text style={styles.caption}>{caption}</Text>}
    </Pressable>
  );
}

function toIconColor(
  colors: ThemeColors,
  tone: NonNullable<IconButtonProps['tone']>,
  isPressed: boolean | undefined
): string {
  const toneColors = { muted: colors.mutedForeground, destructive: colors.destructive };
  return isPressed ? colors.accentForeground : toneColors[tone];
}

const useStyles = themedStyles(colors => ({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 32,
    height: 32,
    borderRadius: radius.pill,
  },
  captionedButton: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.xs,
    borderRadius: radius.row,
  },
  pressedButton: { backgroundColor: colors.accent },
  disabledButton: { opacity: 0.4 },
  caption: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.caption,
    textAlign: 'center',
  },
}));
