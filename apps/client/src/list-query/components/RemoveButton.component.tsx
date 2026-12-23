import X from 'lucide-react-native/icons/x';
import { Pressable } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { iconStrokeWidth, radius } from '../../theme/theme.domain';
import type { RemoveButtonProps } from '../list-query.domain';

export function RemoveButton({ label, onPress }: RemoveButtonProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <Pressable role="button" aria-label={label} style={styles.remove} onPress={onPress}>
      <X size={16} color={colors.mutedForeground} strokeWidth={iconStrokeWidth} aria-hidden />
    </Pressable>
  );
}

const useStyles = themedStyles(() => ({
  remove: {
    width: 32,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
  },
}));
