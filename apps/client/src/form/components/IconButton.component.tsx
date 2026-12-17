import { Pressable, Text } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import type { IconButtonProps } from '../form.domain';

export function IconButton({
  ref,
  label,
  icon: Icon,
  caption,
  disabled,
  isSkippedByTab = false,
  menuState,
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
      tabIndex={isSkippedByTab ? -1 : 0}
      disabled={disabled}
      style={[
        hasCaption ? styles.captionedButton : styles.button,
        disabled && styles.disabledButton,
      ]}
      onPress={onPress}
    >
      <Icon size={18} color={colors.mutedForeground} strokeWidth={iconStrokeWidth} aria-hidden />
      {hasCaption && <Text style={styles.caption}>{caption}</Text>}
    </Pressable>
  );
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
  disabledButton: { opacity: 0.4 },
  caption: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.caption,
    textAlign: 'center',
  },
}));
