import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { iconStrokeWidth } from '../../theme/theme.domain';
import type { OpenRowProps } from '../setting-row.domain';
import { SettingRow } from './SettingRow.component';

export function OpenRow({ label, value, onPress }: OpenRowProps) {
  const { mutedForeground } = useThemeColors();

  return (
    <Pressable
      role="button"
      aria-label={value === undefined ? label : `${label}, ${value}`}
      onPress={onPress}
    >
      <SettingRow label={label}>
        {value !== undefined && (
          <ThemedText variant="muted" numberOfLines={1} style={styles.value}>
            {value}
          </ThemedText>
        )}
        <ChevronRight size={16} color={mutedForeground} strokeWidth={iconStrokeWidth} aria-hidden />
      </SettingRow>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  value: { flexShrink: 1, maxWidth: 210, fontSize: 13.5 },
});
