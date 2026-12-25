import X from 'lucide-react-native/icons/x';
import { Pressable } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { iconStrokeWidth } from '../../theme/theme.domain';
import type { FieldClearButtonProps } from '../button.domain';

export function FieldClearButton({ label, disabled, onPress }: FieldClearButtonProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <Pressable
      role="button"
      aria-label={label}
      disabled={disabled}
      style={styles.clear}
      onPress={onPress}
    >
      <X size={15} color={colors.mutedForeground} strokeWidth={iconStrokeWidth} aria-hidden />
    </Pressable>
  );
}

const useStyles = themedStyles((colors, sizes) => ({
  clear: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 40,
    height: sizes.inputHeight - 2,
    marginRight: -3,
    borderLeftWidth: 1,
    borderLeftColor: colors.input,
  },
}));
