import ChevronDown from 'lucide-react-native/icons/chevron-down';
import { Animated, Pressable, Text, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { useSlideIn } from '../../theme/hooks/use-slide-in.hook';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import {
  fontFamily,
  fontSize,
  iconStrokeWidth,
  radius,
  slideInDistance,
  spacing,
} from '../../theme/theme.domain';
import type { MenuFieldProps } from '../layout.domain';

export function MenuField({
  label,
  valueLabel,
  leading,
  canChoose,
  isSlidingIn = false,
  isOpen,
  onOpen,
  children,
}: MenuFieldProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const slide = useSlideIn(isSlidingIn);
  const slideStyle = {
    opacity: slide,
    transform: [
      { translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [slideInDistance, 0] }) },
    ],
  };

  return (
    <View style={styles.row}>
      <ThemedText variant="label">{label}</ThemedText>
      <Pressable
        role="button"
        aria-label={`${label}, ${valueLabel}`}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        disabled={!canChoose}
        style={styles.trigger}
        onPress={onOpen}
      >
        <Animated.View style={[styles.value, isSlidingIn && slideStyle]}>
          {leading}
          <Text style={styles.triggerLabel}>{valueLabel}</Text>
        </Animated.View>
        {canChoose && (
          <ChevronDown
            size={15}
            color={colors.mutedForeground}
            strokeWidth={iconStrokeWidth}
            aria-hidden
          />
        )}
      </Pressable>
      {children}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    height: 36,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
  },
  value: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  triggerLabel: {
    color: colors.foreground,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.label,
  },
}));
