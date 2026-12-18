import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { StyleSheet, View } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { iconStrokeWidth } from '../../theme/theme.domain';

export function CrumbSeparator() {
  const colors = useThemeColors();

  return (
    <View style={styles.separator}>
      <ChevronRight
        size={14}
        color={colors.mutedForeground}
        strokeWidth={iconStrokeWidth}
        aria-hidden
      />
    </View>
  );
}

const styles = StyleSheet.create({
  separator: { flexShrink: 0 },
});
