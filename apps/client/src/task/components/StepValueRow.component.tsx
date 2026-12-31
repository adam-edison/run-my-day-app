import ChevronDown from 'lucide-react-native/icons/chevron-down';
import { Pressable, StyleSheet, View } from 'react-native';

import { SettingRow } from '../../layout/components/SettingRow.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { iconStrokeWidth } from '../../theme/theme.domain';
import type { StepValueRowProps } from '../step-dialog.domain';

export function StepValueRow({
  label,
  value,
  canEdit,
  popup = 'dialog',
  arrow: Arrow = ChevronDown,
  onPress,
}: StepValueRowProps) {
  const colors = useThemeColors();
  const name = `${label}, ${value}`;
  const shownValue = (
    <ThemedText variant="muted" numberOfLines={1} style={styles.value}>
      {value}
    </ThemedText>
  );

  return canEdit ? (
    <Pressable role="button" aria-label={name} aria-haspopup={popup} onPress={onPress}>
      <SettingRow label={label}>
        {shownValue}
        <Arrow size={16} color={colors.mutedForeground} strokeWidth={iconStrokeWidth} aria-hidden />
      </SettingRow>
    </Pressable>
  ) : (
    <View role="group" aria-label={name}>
      <SettingRow label={label}>{shownValue}</SettingRow>
    </View>
  );
}

const styles = StyleSheet.create({
  value: { flexShrink: 1, maxWidth: '65%' },
});
