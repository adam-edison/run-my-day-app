import Plus from 'lucide-react-native/icons/plus';
import { Pressable, Text } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth } from '../../theme/theme.domain';
import type { AddRowButtonProps } from '../row-controls.domain';

export function AddRowButton({ ref, label, isOpen, canAdd, onPress }: AddRowButtonProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <Pressable
      ref={ref}
      role="button"
      aria-haspopup={isOpen === undefined ? undefined : 'dialog'}
      aria-expanded={isOpen}
      disabled={!canAdd}
      style={[styles.row, !canAdd && styles.disabledRow]}
      onPress={onPress}
    >
      <Plus size={17} color={colors.foreground} strokeWidth={iconStrokeWidth} aria-hidden />
      <Text numberOfLines={1} style={styles.label}>
        {label}
      </Text>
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
  disabledRow: { opacity: 0.42 },
  label: { color: colors.foreground, fontFamily: fontFamily.semibold, fontSize: fontSize.button },
}));
