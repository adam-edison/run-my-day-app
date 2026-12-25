import Check from 'lucide-react-native/icons/check';
import { View } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { radius } from '../../theme/theme.domain';
import type { TickBoxProps } from '../form.domain';

export function TickBox({ isChecked }: TickBoxProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <View style={[styles.box, isChecked && styles.checkedBox]}>
      {isChecked && (
        <Check size={14} color={colors.primaryForeground} strokeWidth={3} aria-hidden />
      )}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  box: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 20,
    height: 20,
    borderWidth: 1.5,
    borderColor: colors.mutedForeground,
    borderRadius: radius.checkbox,
  },
  checkedBox: { borderColor: colors.primary, backgroundColor: colors.primary },
}));
