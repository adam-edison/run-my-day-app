import { Pressable, View } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { iconStrokeWidth, radius } from '../../theme/theme.domain';
import type { FieldIconButtonProps } from '../button.domain';

export function FieldIconButton({
  label,
  icon: Icon,
  isDisabled = false,
  isSkippedByTab = false,
  isBoxed = false,
  onPress,
}: FieldIconButtonProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <Pressable
      role="button"
      aria-label={label}
      disabled={isDisabled}
      tabIndex={isSkippedByTab ? -1 : 0}
      style={[styles.button, isBoxed && styles.boxedButton, isDisabled && styles.disabled]}
      onPress={onPress}
    >
      <View style={isBoxed && styles.box}>
        <Icon size={16} color={colors.foreground} strokeWidth={iconStrokeWidth} aria-hidden />
      </View>
    </Pressable>
  );
}

const useStyles = themedStyles((colors, sizes) => ({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 38,
    height: sizes.inputHeight - 2,
    marginRight: -3,
  },
  boxedButton: { width: 42 },
  box: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 34,
    height: 32,
    borderWidth: 1,
    borderColor: colors.input,
    borderRadius: radius.base,
    backgroundColor: colors.border,
  },
  disabled: { opacity: 0.42 },
}));
