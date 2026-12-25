import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { useThemeColors } from '../hooks/use-theme-colors.hook';
import { iconStrokeWidth } from '../theme.domain';

export function MutedIcon({ icon: Icon, size }: { icon: LucideIcon; size?: number }) {
  const colors = useThemeColors();

  return (
    <View style={[styles.icon, { width: size, height: size }]}>
      <Icon size={14} color={colors.mutedForeground} strokeWidth={iconStrokeWidth} aria-hidden />
    </View>
  );
}

const styles = StyleSheet.create({
  icon: { alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
});
