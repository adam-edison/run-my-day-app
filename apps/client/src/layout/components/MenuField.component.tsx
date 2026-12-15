import ChevronDown from 'lucide-react-native/icons/chevron-down';
import { Pressable, Text, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import type { MenuFieldProps } from '../layout.domain';

export function MenuField({
  label,
  valueLabel,
  leading,
  canChoose,
  isOpen,
  onOpen,
  children,
}: MenuFieldProps) {
  const styles = useStyles();
  const colors = useThemeColors();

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
        {leading}
        <Text style={styles.triggerLabel}>{valueLabel}</Text>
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
  triggerLabel: {
    color: colors.foreground,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.label,
  },
}));
