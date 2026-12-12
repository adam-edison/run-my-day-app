import ListChecks from 'lucide-react-native/icons/list-checks';
import { Pressable, View } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { iconStrokeWidth, radius } from '../../theme/theme.domain';
import type { StepSelectButtonProps } from '../task.domain';

export function StepSelectButton({ disabled, onPress }: StepSelectButtonProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <View style={styles.corner}>
      <Pressable
        role="button"
        aria-label="Select steps"
        disabled={disabled}
        style={[styles.button, disabled && styles.disabled]}
        onPress={onPress}
      >
        <ListChecks size={22} color={colors.foreground} strokeWidth={iconStrokeWidth} aria-hidden />
      </Pressable>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  corner: { alignItems: 'flex-end' },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 52,
    height: 52,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    backgroundColor: colors.popover,
  },
  disabled: { opacity: 0.5 },
}));
