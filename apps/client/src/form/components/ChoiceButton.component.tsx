import ChevronDown from 'lucide-react-native/icons/chevron-down';
import X from 'lucide-react-native/icons/x';
import { Pressable, Text, View } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, radius } from '../../theme/theme.domain';
import type { ChoiceButtonProps } from '../form.domain';

export function ChoiceButton({
  label,
  valueLabel,
  isBare,
  disabled,
  clearLabel,
  onPress,
  onClear,
}: ChoiceButtonProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <View style={[styles.frame, isBare && styles.bareFrame, disabled && styles.disabledFrame]}>
      <Pressable
        role="button"
        aria-label={`${label}, ${valueLabel}`}
        disabled={disabled}
        style={styles.open}
        onPress={onPress}
      >
        <Text numberOfLines={2} style={styles.value}>
          {valueLabel}
        </Text>
        <ChevronDown
          style={styles.icon}
          size={15}
          color={colors.foreground}
          strokeWidth={iconStrokeWidth}
          aria-hidden
        />
      </Pressable>
      {onClear !== undefined && (
        <Pressable
          role="button"
          aria-label={clearLabel}
          disabled={disabled}
          style={styles.clear}
          onPress={onClear}
        >
          <X size={15} color={colors.mutedForeground} strokeWidth={iconStrokeWidth} aria-hidden />
        </Pressable>
      )}
    </View>
  );
}

const useStyles = themedStyles((colors, sizes) => ({
  frame: {
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 140,
    height: sizes.inputHeight,
    borderWidth: 1,
    borderColor: colors.input,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    overflow: 'hidden',
  },
  bareFrame: { flex: 1, minWidth: 0 },
  disabledFrame: { opacity: 0.5 },
  icon: { flexShrink: 0 },
  open: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    height: '100%',
    paddingLeft: 18,
    minWidth: 0,
    paddingRight: 14,
  },
  clear: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 40,
    flexShrink: 0,
    height: '100%',
    borderLeftWidth: 1,
    borderLeftColor: colors.input,
  },
  value: {
    flexShrink: 1,
    color: colors.foreground,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.button,
    lineHeight: 18,
  },
}));
