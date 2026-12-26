import { Pressable, Text } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, iconStrokeWidth } from '../../theme/theme.domain';
import type { WordButtonProps } from '../button.domain';

export function WordButton({
  text,
  icon: Icon,
  isStrong = false,
  isBusy = false,
  onPress,
}: WordButtonProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <Pressable
      role="button"
      aria-busy={isBusy}
      disabled={isBusy}
      style={[styles.button, isBusy && styles.busyButton]}
      onPress={onPress}
    >
      {Icon !== undefined && (
        <Icon size={16} color={colors.foreground} strokeWidth={iconStrokeWidth} aria-hidden />
      )}
      <Text style={[styles.text, isStrong && styles.strongText]}>{text}</Text>
    </Pressable>
  );
}

const useStyles = themedStyles(colors => ({
  button: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 44, paddingHorizontal: 10 },
  busyButton: { opacity: 0.42 },
  text: { color: colors.foreground, fontFamily: fontFamily.medium, fontSize: 14 },
  strongText: { fontFamily: fontFamily.semibold },
}));
