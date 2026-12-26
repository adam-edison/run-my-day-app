import Plus from 'lucide-react-native/icons/plus';
import { Pressable, Text } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth } from '../../theme/theme.domain';
import type { AddRowProps } from '../layout.domain';

export function AddRow({ label, isMenuOpen, onPress }: AddRowProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <Pressable
      role="button"
      aria-haspopup="menu"
      aria-expanded={isMenuOpen}
      style={styles.row}
      onPress={onPress}
    >
      <Plus size={17} color={colors.foreground} strokeWidth={iconStrokeWidth} aria-hidden />
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    height: 46,
    paddingHorizontal: 13,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  label: { color: colors.foreground, fontFamily: fontFamily.semibold, fontSize: fontSize.button },
}));
