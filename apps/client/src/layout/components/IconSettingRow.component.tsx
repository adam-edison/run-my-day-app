import { StyleSheet, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { fontSize, iconStrokeWidth } from '../../theme/theme.domain';
import type { IconSettingRowProps } from '../setting-row.domain';
import { OptionLine } from './OptionLine.component';

export function IconSettingRow({
  icon: Icon,
  label,
  value,
  isValueWhole = false,
  children,
}: IconSettingRowProps) {
  const { mutedForeground } = useThemeColors();
  const isLabelWhole = value !== undefined && !isValueWhole;

  return (
    <OptionLine>
      <View style={styles.icon}>
        <Icon size={16} color={mutedForeground} strokeWidth={iconStrokeWidth} aria-hidden />
      </View>
      <ThemedText numberOfLines={1} style={[styles.label, isLabelWhole && styles.whole]}>
        {label}
      </ThemedText>
      {value !== undefined && (
        <ThemedText
          variant="muted"
          numberOfLines={1}
          style={[styles.value, isValueWhole && styles.whole]}
        >
          {value}
        </ThemedText>
      )}
      {children}
    </OptionLine>
  );
}

const styles = StyleSheet.create({
  icon: { flexShrink: 0 },
  label: { flexGrow: 1, flexShrink: 1, minWidth: 0, fontSize: fontSize.button },
  whole: { flexShrink: 0 },
  value: {
    flexShrink: 1,
    minWidth: 0,
    fontSize: fontSize.label,
    fontVariant: ['tabular-nums'],
  },
});
