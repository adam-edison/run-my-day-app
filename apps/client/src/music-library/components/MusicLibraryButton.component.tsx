import { Pressable, Text } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import type { MusicLibraryButtonProps } from '../music-library.domain';

const buttonHeight = 44;

export function MusicLibraryButton({
  title,
  label,
  icon: Icon,
  variant,
  isDisabled,
  isBusy,
  onPress,
}: MusicLibraryButtonProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const color = variant === 'primary' ? colors.primaryForeground : colors.foreground;

  return (
    <Pressable
      role="button"
      aria-label={label}
      aria-busy={isBusy}
      disabled={isDisabled}
      style={[styles.button, styles[variant], isDisabled && styles.disabled]}
      onPress={onPress}
    >
      {Icon !== undefined && (
        <Icon size={17} color={color} strokeWidth={iconStrokeWidth} aria-hidden />
      )}
      <Text style={[styles.title, variant === 'primary' && styles.primaryTitle, { color }]}>
        {title}
      </Text>
    </Pressable>
  );
}

const useStyles = themedStyles(colors => ({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    height: buttonHeight,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.base,
  },
  primary: { flex: 1, backgroundColor: colors.primary },
  secondary: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.input,
    backgroundColor: colors.card,
  },
  plain: { backgroundColor: 'transparent' },
  disabled: { opacity: 0.5 },
  title: { fontFamily: fontFamily.medium, fontSize: fontSize.label },
  primaryTitle: { fontFamily: fontFamily.semibold },
}));
