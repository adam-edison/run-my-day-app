import { Pressable, Text } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, radius } from '../../theme/theme.domain';
import type { MusicLibraryButtonProps } from '../music-library.domain';

export function MusicLibraryButton({
  title,
  label,
  icon: Icon,
  variant,
  isSmall = false,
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
      style={[
        styles.button,
        styles[variant],
        isSmall && styles.small,
        isDisabled && styles.disabled,
      ]}
      onPress={onPress}
    >
      {Icon !== undefined && (
        <Icon size={16} color={color} strokeWidth={iconStrokeWidth} aria-hidden />
      )}
      <Text
        style={[
          styles.title,
          variant !== 'secondary' && styles.strongTitle,
          isSmall && styles.smallTitle,
          { color },
        ]}
      >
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
    gap: 5,
    height: 40,
    paddingHorizontal: 10,
    borderRadius: radius.base,
  },
  primary: { flex: 1, backgroundColor: colors.primary },
  secondary: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.input,
    backgroundColor: colors.card,
  },
  plain: { marginRight: -8, paddingHorizontal: 8 },
  small: { flexGrow: 0, flexShrink: 0, flexBasis: 'auto', height: 36, paddingHorizontal: 9 },
  disabled: { opacity: 0.42 },
  title: { fontFamily: fontFamily.medium, fontSize: fontSize.button },
  strongTitle: { fontFamily: fontFamily.semibold },
  smallTitle: { fontSize: fontSize.caption },
}));
