import ChevronDown from 'lucide-react-native/icons/chevron-down';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { fontFamily, iconStrokeWidth } from '../../theme/theme.domain';
import type { HistoryRowNameProps } from '../history.domain';

export function HistoryRowName({ name, isStrong, isOpen }: HistoryRowNameProps) {
  const colors = useThemeColors();
  const Arrow = isOpen ? ChevronDown : ChevronRight;

  return (
    <View style={styles.row}>
      <ThemedText numberOfLines={1} style={[styles.name, isStrong && styles.strongName]}>
        {name}
      </ThemedText>
      {isOpen !== undefined && (
        <Arrow size={16} color={colors.mutedForeground} strokeWidth={iconStrokeWidth} aria-hidden />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 5, minWidth: 0 },
  name: { flexShrink: 1, minWidth: 0, lineHeight: 20 },
  strongName: { fontFamily: fontFamily.semibold },
});
