import { Pressable, Text } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, iconStrokeWidth, radius } from '../../theme/theme.domain';
import type { TextButtonProps } from '../button.domain';

export function TextButton({ title, icon: Icon, onPress }: TextButtonProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <Pressable role="button" hitSlop={4} style={styles.button} onPress={onPress}>
      {Icon !== undefined && (
        <Icon size={14} color={colors.foreground} strokeWidth={iconStrokeWidth} aria-hidden />
      )}
      <Text style={styles.title}>{title}</Text>
    </Pressable>
  );
}

const useStyles = themedStyles(colors => ({
  button: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 35,
    paddingHorizontal: 8,
    borderRadius: radius.base,
  },
  title: { color: colors.foreground, fontFamily: fontFamily.semibold, fontSize: 13.5 },
}));
