import X from 'lucide-react-native/icons/x';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { iconStrokeWidth } from '../../theme/theme.domain';
import type { PanelHeaderProps } from '../layout.domain';

export function PanelHeader({ title, closeLabel = 'Close', onClose }: PanelHeaderProps) {
  const colors = useThemeColors();

  return (
    <View style={styles.header}>
      <ThemedText
        role="heading"
        aria-level={2}
        variant="sectionTitle"
        numberOfLines={1}
        style={styles.title}
      >
        {title}
      </ThemedText>
      <Pressable role="button" aria-label={closeLabel} style={styles.close} onPress={onClose}>
        <X size={19} color={colors.foreground} strokeWidth={iconStrokeWidth} aria-hidden />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', height: 48, paddingLeft: 15 },
  title: { flex: 1, minWidth: 0 },
  close: { alignItems: 'center', justifyContent: 'center', width: 42, height: 44 },
});
